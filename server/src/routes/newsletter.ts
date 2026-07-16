import { Router, Request, Response } from 'express';
import Newsletter from '../models/Newsletter';

const router = Router();

// POST /api/newsletter - Subscribe to newsletter
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;

    if (!email) {
      res.status(400).json({ success: false, error: 'Email is required' });
      return;
    }

    // Check if already subscribed
    const existing = await Newsletter.findOne({ email: email.toLowerCase() });
    if (existing) {
      if (existing.active) {
        res.status(200).json({ success: true, message: 'You are already subscribed!' });
        return;
      }
      existing.active = true;
      await existing.save();
      res.status(200).json({ success: true, message: 'Welcome back! You have been re-subscribed.' });
      return;
    }

    const subscriber = new Newsletter({ email });
    await subscriber.save();

    res.status(201).json({
      success: true,
      message: 'Thank you for subscribing to our newsletter!'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to subscribe' });
  }
});

export default router;
