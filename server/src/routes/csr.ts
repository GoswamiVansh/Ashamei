import { isNonEmptyString, isValidEmail } from '../middleware/validation';
import { Router, Request, Response } from 'express';
import Csr from '../models/Csr';
import { adminAuthMiddleware } from '../middlewares/authMiddleware';
import { writeLimiter } from '../middleware/security';

const router = Router();

// POST /api/csr - Submit CSR collaboration inquiry
router.post('/', writeLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const { companyName, cin, contactPerson, designation, email, phone, budget, csrPillars, notes } = req.body;

    if (![companyName, contactPerson, email, phone, budget, notes].every(value => isNonEmptyString(value) && value.length <= 10000) || !isValidEmail(email)) {
      res.status(400).json({ success: false, error: 'Required fields: companyName, contactPerson, email, phone, budget, notes' });
      return;
    }

    const csrEntry = new Csr({
      companyName, cin, contactPerson, designation, email, phone, budget, csrPillars, notes
    });
    await csrEntry.save();

    res.status(201).json({
      success: true,
      message: 'CSR collaboration proposal received! Our compliance & audit team will share project utilization and baseline documentation shortly.',
      data: csrEntry
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to submit CSR collaboration inquiry' });
  }
});

// GET /api/csr - Get all CSR inquiries (admin only)
router.get('/', adminAuthMiddleware, async (_req: Request, res: Response): Promise<void> => {
  try {
    const csrEntries = await Csr.find().sort({ createdAt: -1 });
    res.json({ success: true, data: csrEntries });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch CSR inquiries' });
  }
});

export default router;
