import { isNonEmptyString, isValidEmail } from '../middleware/validation';
import { Router, Request, Response } from 'express';
import Contact from '../models/Contact';
import { adminAuthMiddleware } from '../middlewares/authMiddleware';
import { writeLimiter } from '../middleware/security';

const router = Router();

// POST /api/contact - Submit contact form
router.post('/', writeLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, subject, message } = req.body;

    if (![name, email, subject, message].every(value => isNonEmptyString(value) && value.length <= 10000) || !isValidEmail(email)) {
      res.status(400).json({ success: false, error: 'All fields are required' });
      return;
    }

    const contact = new Contact({ name, email, subject, message });
    await contact.save();

    res.status(201).json({
      success: true,
      message: 'Thank you for reaching out! We will get back to you soon.',
      data: contact
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to submit contact form' });
  }
});

// GET /api/contact - Get all contacts (admin only)
router.get('/', adminAuthMiddleware, async (_req: Request, res: Response): Promise<void> => {
  try {
    const contacts = await Contact.find().sort({ createdAt: -1 });
    res.json({ success: true, data: contacts });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch contacts' });
  }
});

export default router;
