import { isNonEmptyString, isValidEmail } from '../middleware/validation';
import { Router, Request, Response } from 'express';
import Volunteer from '../models/Volunteer';
import { adminAuthMiddleware } from '../middlewares/authMiddleware';
import { writeLimiter } from '../middleware/security';

const router = Router();

// POST /api/volunteer - Register as volunteer
router.post('/', writeLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const { firstName, lastName, email, phone, city, interests, experience, availability, message } = req.body;

    if (![firstName, lastName, email, phone, city, availability].every(value => isNonEmptyString(value) && value.length <= 10000) || !isValidEmail(email)) {
      res.status(400).json({ success: false, error: 'Required fields: firstName, lastName, email, phone, city, availability' });
      return;
    }

    const volunteer = new Volunteer({
      firstName, lastName, email, phone, city, interests, experience, availability, message
    });
    await volunteer.save();

    res.status(201).json({
      success: true,
      message: 'Thank you for volunteering! We will reach out to you soon.',
      data: volunteer
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to register volunteer' });
  }
});

// GET /api/volunteer - Get all volunteers (admin only)
router.get('/', adminAuthMiddleware, async (_req: Request, res: Response): Promise<void> => {
  try {
    const volunteers = await Volunteer.find().sort({ createdAt: -1 });
    res.json({ success: true, data: volunteers });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch volunteers' });
  }
});

export default router;
