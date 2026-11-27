import { Router, Request, Response } from 'express';
import ExcelJS from 'exceljs';
import Donation from '../models/Donation';
import RecurringDonation from '../models/RecurringDonation';
import PaymentTransaction from '../models/PaymentTransaction';
import Receipt from '../models/Receipt';
import { adminAuthMiddleware, authMiddleware } from '../middlewares/authMiddleware';
import { writeLimiter } from '../middleware/security';
import { validateObjectId, isValidEmail, isValidPAN } from '../middleware/validation';
import { generateDonationCertificate, buildCertificateNumber } from '../utils/certificate';
import { createRazorpayOrder, verifyPaymentSignature, isRazorpayConfigured } from '../utils/razorpay';
import { markDonationPaid } from '../utils/donationPayment';
import env from '../config/env';

const router = Router();

/* -------------------------------------------------------------------------- */
/*  Helper: optional auth — attaches req.user if token present, never rejects */
/* -------------------------------------------------------------------------- */
const optionalAuth = async (req: Request, res: Response, next: Function) => {
  try {
    const { verifyAccessToken } = await import('../utils/authToken');
    const { accessToken } = req.cookies;
    if (accessToken) {
      const decoded = await verifyAccessToken(accessToken);
      req.user = decoded;
    }
  } catch {
    // Token invalid/expired — proceed as anonymous
  }
  next();
};

/* -------------------------------------------------------------------------- */
/*        POST /api/donate — Submit donation intent (public + optional auth)  */
/* -------------------------------------------------------------------------- */
router.post('/', writeLimiter, optionalAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const { firstName, lastName, email, phone, pan, amount, frequency, program, message } = req.body;

    if (!firstName || !lastName || !email || !amount) {
      res.status(400).json({ success: false, error: 'Required fields: firstName, lastName, email, amount' });
      return;
    }

    if (!isValidEmail(email)) {
      res.status(400).json({ success: false, error: 'Please provide a valid email address' });
      return;
    }

    // PAN is optional, but when supplied it must be a well-formed Indian PAN.
    const trimmedPan = typeof pan === 'string' ? pan.trim() : '';
    if (trimmedPan && !isValidPAN(trimmedPan)) {
      res.status(400).json({ success: false, error: 'Please provide a valid PAN (e.g. ABCDE1234F)' });
      return;
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount < 1) {
      res.status(400).json({ success: false, error: 'Amount must be a number of at least 1' });
      return;
    }

    const donation = new Donation({
      firstName, lastName, email, phone,
      pan: trimmedPan ? trimmedPan.toUpperCase() : undefined,
      amount: numericAmount, frequency, program, message,
      currency: 'INR',
      paymentMethod: isRazorpayConfigured() ? 'razorpay' : undefined,
      status: 'pending',
      userId: req.user?._id || undefined,
    });
    await donation.save();

    // Without a configured gateway, fall back to recording the intent only.
    if (!isRazorpayConfigured()) {
      const donObj = donation.toObject();
      res.status(201).json({
        success: true,
        message: 'Thank you for your generous donation intent! Our team will contact you shortly.',
        data: {
          ...donObj,
          donation: donObj,
        },
      });
      return;
    }

    try {
      const order = await createRazorpayOrder(
        donation.amount,
        donation.currency,
        `don_${donation._id}`,
        { donationId: String(donation._id), program: program || 'general' },
      );

      donation.gatewayOrderId = order.id;
      await donation.save();

      await PaymentTransaction.create({
        donationId: donation._id,
        userId: req.user?._id || undefined,
        provider: 'razorpay',
        providerTransactionId: order.id,
        amount: donation.amount,
        currency: donation.currency,
        status: 'initiated',
      });

      const donObj = donation.toObject();
      res.status(201).json({
        success: true,
        message: 'Donation created. Complete the payment to confirm your contribution.',
        data: {
          ...donObj,
          donation: donObj,
          order: { id: order.id, amount: order.amount, currency: order.currency },
          keyId: env.razorpay.keyId,
        },
      });
    } catch (orderError) {
      // The pending donation is kept so the attempt is not lost; the donor is
      // told payment could not start.
      res.status(502).json({ success: false, error: 'Could not start the payment. Please try again shortly.' });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to process donation' });
  }
});

/* -------------------------------------------------------------------------- */
/*   POST /api/donate/:id/verify — Confirm a Razorpay payment (signature)      */
/* -------------------------------------------------------------------------- */
/* Called by the browser after Checkout succeeds. The signature is an HMAC with */
/* the server-only key secret, so a forged "success" cannot pass this check.    */
/* The Razorpay webhook is the redundant, authoritative confirmation.           */
router.post('/:id/verify', writeLimiter, optionalAuth, validateObjectId('id'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = req.body;

    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      res.status(404).json({ success: false, error: 'Donation not found' });
      return;
    }

    // The order must be the one this donation was created with.
    if (!donation.gatewayOrderId || donation.gatewayOrderId !== razorpay_order_id) {
      res.status(400).json({ success: false, error: 'Payment does not match this donation' });
      return;
    }

    if (!verifyPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
      await PaymentTransaction.findOneAndUpdate(
        { donationId: donation._id },
        { status: 'failed' },
      );
      res.status(400).json({ success: false, error: 'Payment verification failed' });
      return;
    }

    await markDonationPaid(donation, razorpay_payment_id);

    res.json({ success: true, message: 'Payment confirmed. Thank you for your contribution!', data: { donation } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to verify payment' });
  }
});

/* -------------------------------------------------------------------------- */
/*  Admin contribution query — shared by the list and the Excel export.        */
/*  Supports a status filter and a case-insensitive search over the donor's     */
/*  name, email, PAN and phone. The search term is regex-escaped so a stray     */
/*  character cannot change the query.                                          */
/* -------------------------------------------------------------------------- */
const VALID_DONATION_STATUSES = ['pending', 'completed', 'failed', 'cancelled', 'refunded'];

const buildAdminDonationQuery = (rawStatus?: unknown, rawSearch?: unknown): Record<string, unknown> => {
  const query: Record<string, unknown> = {};

  const status = typeof rawStatus === 'string' ? rawStatus.trim().toLowerCase() : '';
  if (status && VALID_DONATION_STATUSES.includes(status)) query.status = status;

  const search = typeof rawSearch === 'string' ? rawSearch.trim() : '';
  if (search) {
    const safe = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rx = new RegExp(safe, 'i');
    query.$or = [{ firstName: rx }, { lastName: rx }, { email: rx }, { pan: rx }, { phone: rx }];
  }

  return query;
};

/* -------------------------------------------------------------------------- */
/*   GET /api/donate — Admin: filterable, paginated contributions (full info)  */
/* -------------------------------------------------------------------------- */
router.get('/', adminAuthMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = '1', limit = '20', status, search } = req.query;
    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit as string, 10) || 20));
    const query = buildAdminDonationQuery(status, search);

    const [donations, total] = await Promise.all([
      Donation.find(query)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Donation.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: donations,
      meta: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) || 1 },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch donations' });
  }
});

/* -------------------------------------------------------------------------- */
/*   GET /api/donate/export — Admin: download contributions as an Excel file    */
/* -------------------------------------------------------------------------- */
/* Honours the same status/search filters as the list, but exports every match  */
/* (not just the current page) into a formatted .xlsx workbook.                  */
router.get('/export', adminAuthMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, search } = req.query;
    const query = buildAdminDonationQuery(status, search);

    const donations = await Donation.find(query).sort({ createdAt: -1 }).lean();

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Ashamei Foundation';
    workbook.created = new Date();
    const sheet = workbook.addWorksheet('Contributions');

    sheet.columns = [
      { header: 'Date', key: 'date', width: 22 },
      { header: 'First Name', key: 'firstName', width: 16 },
      { header: 'Last Name', key: 'lastName', width: 16 },
      { header: 'Email', key: 'email', width: 28 },
      { header: 'Phone', key: 'phone', width: 16 },
      { header: 'PAN', key: 'pan', width: 14 },
      { header: 'Amount', key: 'amount', width: 14 },
      { header: 'Currency', key: 'currency', width: 10 },
      { header: 'Program', key: 'program', width: 20 },
      { header: 'Frequency', key: 'frequency', width: 14 },
      { header: 'Status', key: 'status', width: 14 },
      { header: 'Payment Method', key: 'paymentMethod', width: 16 },
      { header: 'Order ID', key: 'gatewayOrderId', width: 24 },
      { header: 'Payment ID', key: 'gatewayPaymentId', width: 24 },
      { header: 'Message', key: 'message', width: 32 },
    ];
    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF042F2E' } };
    headerRow.alignment = { vertical: 'middle' };

    donations.forEach((d) => {
      sheet.addRow({
        date: new Date(d.completedAt || d.createdAt).toLocaleString('en-IN'),
        firstName: d.firstName,
        lastName: d.lastName,
        email: d.email,
        phone: d.phone || '',
        pan: d.pan || '',
        amount: d.amount,
        currency: d.currency || 'INR',
        program: d.program || 'General Fund',
        frequency: d.frequency,
        status: d.status,
        paymentMethod: d.paymentMethod || '',
        gatewayOrderId: d.gatewayOrderId || '',
        gatewayPaymentId: d.gatewayPaymentId || '',
        message: d.message || '',
      });
    });

    sheet.getColumn('amount').numFmt = '#,##0';
    sheet.views = [{ state: 'frozen', ySplit: 1 }];

    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="ashamei-contributions-${stamp}.xlsx"`);
    res.setHeader('Cache-Control', 'no-store');
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to export contributions' });
  }
});

/* -------------------------------------------------------------------------- */
/*        GET /api/donate/analytics — Admin donation analytics                */
/* -------------------------------------------------------------------------- */
router.get('/analytics', adminAuthMiddleware, async (_req: Request, res: Response): Promise<void> => {
  try {
    // Total stats
    const totalDonations = await Donation.countDocuments();
    const completedDonations = await Donation.countDocuments({ status: 'completed' });
    const pendingDonations = await Donation.countDocuments({ status: 'pending' });
    const failedDonations = await Donation.countDocuments({ status: 'failed' });

    // Total amount (completed only)
    const totalAmountResult = await Donation.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const totalAmount = totalAmountResult[0]?.total || 0;

    // All donations amount (including pending — for overall visibility)
    const allAmountResult = await Donation.aggregate([
      { $match: { status: { $in: ['completed', 'pending'] } } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const allAmount = allAmountResult[0]?.total || 0;

    // Category-wise breakdown (for pie chart).
    // Completed only, so it reconciles with "Total Amount Raised". A blank or
    // missing program is normalised to "General Fund" (an empty string is not
    // null, so $ifNull alone would leak it into a stray "Unspecified" slice).
    const categoryBreakdown = await Donation.aggregate([
      { $match: { status: 'completed' } },
      {
        $group: {
          _id: {
            $cond: [
              { $or: [{ $eq: ['$program', null] }, { $eq: ['$program', ''] }] },
              'General Fund',
              '$program'
            ]
          },
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { totalAmount: -1 } }
    ]);

    // Monthly trend (last 12 months — for bar chart)
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11);
    twelveMonthsAgo.setDate(1);
    twelveMonthsAgo.setHours(0, 0, 0, 0);

    const monthlyTrend = await Donation.aggregate([
      { $match: { createdAt: { $gte: twelveMonthsAgo }, status: { $in: ['completed', 'pending'] } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Frequency breakdown (one-time vs recurring types)
    const frequencyBreakdown = await Donation.aggregate([
      { $match: { status: { $in: ['completed', 'pending'] } } },
      {
        $group: {
          _id: '$frequency',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { totalAmount: -1 } }
    ]);

    // Status breakdown (for status pie chart)
    const statusBreakdown = await Donation.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Recent donations (last 10)
    const recentDonations = await Donation.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .select('firstName lastName email pan amount program frequency status createdAt')
      .lean();

    // Active recurring count
    const activeRecurring = await RecurringDonation.countDocuments({ status: 'active' });

    res.json({
      success: true,
      data: {
        summary: {
          totalDonations,
          completedDonations,
          pendingDonations,
          failedDonations,
          totalAmount,
          allAmount,
          activeRecurring,
        },
        categoryBreakdown,
        monthlyTrend,
        frequencyBreakdown,
        statusBreakdown,
        recentDonations,
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch donation analytics' });
  }
});

/* -------------------------------------------------------------------------- */
/*   GET /api/donate/my/summary — Donor's aggregated stats (authenticated)    */
/* -------------------------------------------------------------------------- */
router.get('/my/summary', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!._id;

    const totalResult = await Donation.aggregate([
      { $match: { userId: new (require('mongoose').Types.ObjectId)(userId), status: 'completed' } },
      { $group: { _id: null, totalAmount: { $sum: '$amount' }, count: { $sum: 1 } } }
    ]);

    const totalDonated = totalResult[0]?.totalAmount || 0;
    const donationCount = totalResult[0]?.count || 0;

    const allDonationsCount = await Donation.countDocuments({ userId });
    const activeRecurring = await RecurringDonation.countDocuments({ userId, status: 'active' });

    const recurringAmountResult = await RecurringDonation.aggregate([
      { $match: { userId: new (require('mongoose').Types.ObjectId)(userId), status: 'active' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const recurringCommitment = recurringAmountResult[0]?.total || 0;

    // Initiative breakdown
    const initiativeBreakdown = await Donation.aggregate([
      { $match: { userId: new (require('mongoose').Types.ObjectId)(userId), status: { $in: ['completed', 'pending'] } } },
      {
        $group: {
          _id: { $ifNull: ['$program', 'General Fund'] },
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { totalAmount: -1 } }
    ]);

    res.json({
      success: true,
      data: {
        totalDonated,
        donationCount,
        completedCount: donationCount,
        allDonationsCount,
        activeRecurring,
        recurringCommitment,
        initiativeBreakdown,
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch donation summary' });
  }
});

/* -------------------------------------------------------------------------- */
/*   GET /api/donate/my — Donor's paginated donation history (authenticated)  */
/* -------------------------------------------------------------------------- */
router.get('/my', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!._id;
    const {
      page = '1',
      limit = '10',
      status,
      program,
      frequency,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.max(1, Math.min(50, parseInt(limit as string, 10) || 10));

    const query: Record<string, unknown> = { userId };
    if (status) query.status = status;
    if (program) query.program = program;
    if (frequency) query.frequency = frequency;

    const sortField = ['createdAt', 'amount', 'status'].includes(sortBy as string) ? sortBy as string : 'createdAt';
    const sortDir = sortOrder === 'asc' ? 1 : -1;

    const [donations, total] = await Promise.all([
      Donation.find(query)
        .sort({ [sortField]: sortDir })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Donation.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: donations,
      meta: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch donation history' });
  }
});

/* -------------------------------------------------------------------------- */
/*   GET /api/donate/my/recurring — Donor's recurring donations               */
/* -------------------------------------------------------------------------- */
router.get('/my/recurring', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!._id;
    const recurring = await RecurringDonation.find({ userId }).sort({ createdAt: -1 }).lean();

    // For each recurring donation, get its generated payments
    const recurringWithPayments = await Promise.all(
      recurring.map(async (rec) => {
        const payments = await Donation.find({ recurringDonationId: rec._id })
          .sort({ createdAt: -1 })
          .limit(12)
          .select('amount status createdAt completedAt')
          .lean();
        return { ...rec, payments };
      })
    );

    res.json({ success: true, data: recurringWithPayments });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch recurring donations' });
  }
});

/* -------------------------------------------------------------------------- */
/*   GET /api/donate/my/:id — Single donation detail (authenticated)          */
/* -------------------------------------------------------------------------- */
router.get('/my/:id', authMiddleware, validateObjectId('id'), async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!._id;
    const { id } = req.params;

    const donation = await Donation.findOne({ _id: id, userId }).lean();
    if (!donation) {
      res.status(404).json({ success: false, error: 'Donation not found' });
      return;
    }

    // Fetch associated transaction, receipt, recurring info
    const [transaction, receipt, recurringDonation] = await Promise.all([
      PaymentTransaction.findOne({ donationId: id, userId }).lean(),
      Receipt.findOne({ donationId: id, userId }).lean(),
      donation.recurringDonationId
        ? RecurringDonation.findOne({ _id: donation.recurringDonationId, userId }).lean()
        : null,
    ]);

    res.json({
      success: true,
      data: {
        donation,
        transaction,
        receipt,
        recurringDonation,
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch donation detail' });
  }
});

/* -------------------------------------------------------------------------- */
/*   GET /api/donate/:id/certificate — Download Certificate of Appreciation    */
/* -------------------------------------------------------------------------- */
/* Public by design: a donor (guest or logged-in) receives the donation id in  */
/* the POST response and can immediately download their personalised           */
/* certificate. Values are read from the stored donation, never the request,   */
/* so the name/amount/date on the certificate cannot be forged by the caller.  */
router.get('/:id/certificate', validateObjectId('id'), async (req: Request, res: Response): Promise<void> => {
  try {
    const donation = await Donation.findById(req.params.id)
      .select('firstName lastName amount currency completedAt createdAt')
      .lean();

    if (!donation) {
      res.status(404).json({ success: false, error: 'Donation not found' });
      return;
    }

    const name = `${donation.firstName} ${donation.lastName}`.trim();
    const date = new Date(donation.completedAt || donation.createdAt || Date.now());
    const certificateNumber = buildCertificateNumber(String(donation._id), date);

    const pdfBytes = await generateDonationCertificate({
      name,
      amount: donation.amount,
      currency: donation.currency,
      date,
      certificateNumber,
    });

    const safeName = name.replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'donor';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="ashamei-certificate-${safeName}.pdf"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(Buffer.from(pdfBytes));
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to generate certificate' });
  }
});

export default router;
