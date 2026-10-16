import { isNonEmptyString, isValidEmail } from '../middleware/validation';
import { Router, Request, Response } from 'express';
import Partnership from '../models/Partnership';
import { adminAuthMiddleware } from '../middlewares/authMiddleware';
import { writeLimiter } from '../middleware/security';

const router = Router();

// POST /api/partnership - Submit institutional partnership application
router.post('/', writeLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const { orgName, orgType, contactName, email, phone, website, focusAreas, scope, message } = req.body;

    if (![orgName, orgType, contactName, email, phone, scope].every(value => isNonEmptyString(value) && value.length <= 10000) || !isValidEmail(email)) {
      res.status(400).json({ success: false, error: 'Required fields: orgName, orgType, contactName, email, phone, scope' });
      return;
    }

    const partnership = new Partnership({
      orgName, orgType, contactName, email, phone, website, focusAreas, scope, message
    });
    await partnership.save();

    res.status(201).json({
      success: true,
      message: 'Institutional partnership inquiry submitted successfully! Our partnership director will connect with you.',
      data: partnership
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to submit institutional partnership inquiry' });
  }
});

// GET /api/partnership - Get all partnership inquiries (admin only)
router.get('/', adminAuthMiddleware, async (_req: Request, res: Response): Promise<void> => {
  try {
    const partnerships = await Partnership.find().sort({ createdAt: -1 });
    res.json({ success: true, data: partnerships });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch partnership inquiries' });
  }
});

export default router;
