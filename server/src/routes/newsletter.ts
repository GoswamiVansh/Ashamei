import { Router, Request, Response } from 'express';
import ExcelJS from 'exceljs';
import Newsletter from '../models/Newsletter';
import { writeLimiter } from '../middleware/security';
import { isValidEmail } from '../middleware/validation';
import { adminAuthMiddleware } from '../middlewares/authMiddleware';
import { sendWelcomeEmail } from '../utils/mailer';

const router = Router();

/* -------------------------------------------------------------------------- */
/*  POST /api/newsletter — Subscribe (public)                                  */
/* -------------------------------------------------------------------------- */
router.post('/', writeLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, source } = req.body;

    if (!email) {
      res.status(400).json({ success: false, error: 'Email is required' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ success: false, error: 'Please provide a valid email address' });
      return;
    }

    const normalized = email.trim().toLowerCase();
    const src = typeof source === 'string' && source.trim() ? source.trim().slice(0, 32) : 'footer';

    const existing = await Newsletter.findOne({ email: normalized });
    if (existing) {
      if (existing.active) {
        res.status(200).json({ success: true, message: 'You are already subscribed!' });
        return;
      }
      existing.active = true;
      existing.unsubscribedAt = undefined;
      await existing.save();
      // Re-welcome (best-effort) so a returning subscriber still gets context.
      void sendWelcomeEmail(existing.email, existing.unsubscribeToken);
      res.status(200).json({ success: true, message: 'Welcome back! You have been re-subscribed.' });
      return;
    }

    const subscriber = await Newsletter.create({ email: normalized, source: src });
    // Fire-and-forget: a mail outage must not fail the subscription.
    void sendWelcomeEmail(subscriber.email, subscriber.unsubscribeToken);

    res.status(201).json({ success: true, message: 'Thank you for subscribing to our newsletter!' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to subscribe' });
  }
});

/* -------------------------------------------------------------------------- */
/*  Unsubscribe (public, token-based). Supports GET (one-click from an email   */
/*  client) and POST (from the unsubscribe page). Idempotent.                   */
/* -------------------------------------------------------------------------- */
const handleUnsubscribe = async (token: unknown, res: Response): Promise<void> => {
  const value = typeof token === 'string' ? token.trim() : '';
  if (!value) {
    res.status(400).json({ success: false, error: 'Unsubscribe token is required' });
    return;
  }

  const subscriber = await Newsletter.findOne({ unsubscribeToken: value });
  if (!subscriber) {
    res.status(404).json({ success: false, error: 'This unsubscribe link is invalid or has expired.' });
    return;
  }

  if (subscriber.active) {
    subscriber.active = false;
    subscriber.unsubscribedAt = new Date();
    await subscriber.save();
  }

  res.json({ success: true, message: 'You have been unsubscribed. We are sorry to see you go.', email: subscriber.email });
};

router.post('/unsubscribe', writeLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    await handleUnsubscribe(req.body?.token, res);
  } catch {
    res.status(500).json({ success: false, error: 'Failed to unsubscribe' });
  }
});

router.get('/unsubscribe', async (req: Request, res: Response): Promise<void> => {
  try {
    await handleUnsubscribe(req.query?.token, res);
  } catch {
    res.status(500).json({ success: false, error: 'Failed to unsubscribe' });
  }
});

/* -------------------------------------------------------------------------- */
/*  Admin: shared filter for the subscriber list and the Excel export.         */
/* -------------------------------------------------------------------------- */
const buildSubscriberQuery = (rawStatus?: unknown, rawSearch?: unknown): Record<string, unknown> => {
  const query: Record<string, unknown> = {};
  const status = typeof rawStatus === 'string' ? rawStatus.trim().toLowerCase() : '';
  if (status === 'active') query.active = true;
  else if (status === 'inactive') query.active = false;

  const search = typeof rawSearch === 'string' ? rawSearch.trim() : '';
  if (search) {
    const safe = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.email = new RegExp(safe, 'i');
  }
  return query;
};

/* -------------------------------------------------------------------------- */
/*  GET /api/newsletter/admin/subscribers — list (admin)                       */
/* -------------------------------------------------------------------------- */
router.get('/admin/subscribers', adminAuthMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = '1', limit = '20', status, search } = req.query;
    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit as string, 10) || 20));
    const query = buildSubscriberQuery(status, search);

    const [subscribers, total, activeCount] = await Promise.all([
      Newsletter.find(query)
        .select('email active source subscribedAt unsubscribedAt')
        .sort({ subscribedAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Newsletter.countDocuments(query),
      Newsletter.countDocuments({ active: true }),
    ]);

    res.json({
      success: true,
      data: subscribers,
      meta: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) || 1, activeCount },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch subscribers' });
  }
});

/* -------------------------------------------------------------------------- */
/*  GET /api/newsletter/admin/subscribers/export — Excel (admin)               */
/* -------------------------------------------------------------------------- */
router.get('/admin/subscribers/export', adminAuthMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, search } = req.query;
    const query = buildSubscriberQuery(status, search);
    const subscribers = await Newsletter.find(query).sort({ subscribedAt: -1 }).lean();

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Ashamei Foundation';
    workbook.created = new Date();
    const sheet = workbook.addWorksheet('Subscribers');
    sheet.columns = [
      { header: 'Email', key: 'email', width: 34 },
      { header: 'Status', key: 'status', width: 14 },
      { header: 'Source', key: 'source', width: 14 },
      { header: 'Subscribed On', key: 'subscribedAt', width: 24 },
      { header: 'Unsubscribed On', key: 'unsubscribedAt', width: 24 },
    ];
    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF042F2E' } };

    subscribers.forEach((s) => {
      sheet.addRow({
        email: s.email,
        status: s.active ? 'Active' : 'Unsubscribed',
        source: s.source || '',
        subscribedAt: s.subscribedAt ? new Date(s.subscribedAt).toLocaleString('en-IN') : '',
        unsubscribedAt: s.unsubscribedAt ? new Date(s.unsubscribedAt).toLocaleString('en-IN') : '',
      });
    });
    sheet.views = [{ state: 'frozen', ySplit: 1 }];

    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="ashamei-subscribers-${stamp}.xlsx"`);
    res.setHeader('Cache-Control', 'no-store');
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to export subscribers' });
  }
});

/* -------------------------------------------------------------------------- */
/*  DELETE /api/newsletter/admin/subscribers/:id — remove a subscriber (admin) */
/* -------------------------------------------------------------------------- */
router.delete('/admin/subscribers/:id', adminAuthMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const removed = await Newsletter.findByIdAndDelete(req.params.id);
    if (!removed) {
      res.status(404).json({ success: false, error: 'Subscriber not found' });
      return;
    }
    res.json({ success: true, message: 'Subscriber removed' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to remove subscriber' });
  }
});

export default router;
