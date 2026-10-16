import { isNonEmptyString } from '../middleware/validation';
import { Router, Request, Response } from 'express';
import BeneficiaryApplication from '../models/BeneficiaryApplication';
import { adminAuthMiddleware } from '../middlewares/authMiddleware';
import { writeLimiter } from '../middleware/security';
import { validateObjectId, isValidEmail } from '../middleware/validation';

const router = Router();

// POST /api/applications - Submit a new application
router.post('/', writeLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, phone, pillar, description } = req.body;

    if (![name, email, phone, pillar, description].every(value => isNonEmptyString(value) && value.length <= 10000) || !isValidEmail(email)) {
      res.status(400).json({ success: false, error: 'All fields are required' });
      return;
    }

    if (!isValidEmail(email)) {
      res.status(400).json({ success: false, error: 'Please provide a valid email address' });
      return;
    }

    const application = new BeneficiaryApplication({ name, email, phone, pillar, description });
    await application.save();

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully. We will review and contact you soon.',
      data: application
    });
  } catch (error: any) {
    if (error?.name === 'ValidationError') {
      res.status(400).json({ success: false, error: 'Please provide valid application details and select a supported assistance pillar.' });
      return;
    }
    res.status(500).json({ success: false, error: 'Failed to submit application' });
  }
});

// GET /api/applications - Get all applications (admin only)
router.get('/', adminAuthMiddleware, async (_req: Request, res: Response): Promise<void> => {
  try {
    const applications = await BeneficiaryApplication.find().sort({ createdAt: -1 });
    res.json({ success: true, data: applications });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch applications' });
  }
});

// PATCH /api/applications/:id/status - Update application status (admin only)
router.patch('/:id/status', adminAuthMiddleware, validateObjectId('id'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['Pending', 'Reviewed', 'Approved', 'Rejected'].includes(status)) {
      res.status(400).json({ success: false, error: 'Invalid status' });
      return;
    }

    const application = await BeneficiaryApplication.findByIdAndUpdate(
      id,
      { status, updatedAt: new Date() },
      { new: true }
    );

    if (!application) {
      res.status(404).json({ success: false, error: 'Application not found' });
      return;
    }

    res.json({
      success: true,
      message: 'Status updated successfully',
      data: application
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update application status' });
  }
});

export default router;
