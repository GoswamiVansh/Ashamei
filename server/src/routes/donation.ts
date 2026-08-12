import { Router, Request, Response } from 'express';
import Donation from '../models/Donation';
import { adminAuthMiddleware } from '../middlewares/authMiddleware';
import { writeLimiter } from '../middleware/security';

const router = Router();

// POST /api/donate - Submit donation intent
router.post('/', writeLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const { firstName, lastName, email, phone, amount, frequency, program, message } = req.body;

    if (!firstName || !lastName || !email || !amount) {
      res.status(400).json({ success: false, error: 'Required fields: firstName, lastName, email, amount' });
      return;
    }

    const donation = new Donation({
      firstName, lastName, email, phone, amount, frequency, program, message,
      status: 'pending'
    });
    await donation.save();

    res.status(201).json({
      success: true,
      message: 'Thank you for your generous donation intent! Our team will contact you shortly.',
      data: donation
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to process donation' });
  }
});

// GET /api/donate - Get all donations (admin only)
router.get('/', adminAuthMiddleware, async (_req: Request, res: Response): Promise<void> => {
  try {
    const donations = await Donation.find().sort({ createdAt: -1 });
    res.json({ success: true, data: donations });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch donations' });
  }
});

export default router;
