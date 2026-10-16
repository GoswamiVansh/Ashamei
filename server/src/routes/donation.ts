import { Router, Request, Response } from 'express';
import Donation from '../models/Donation';
import RecurringDonation from '../models/RecurringDonation';
import PaymentTransaction from '../models/PaymentTransaction';
import Receipt from '../models/Receipt';
import { adminAuthMiddleware, authMiddleware } from '../middlewares/authMiddleware';
import { writeLimiter } from '../middleware/security';
import { validateObjectId, isValidEmail } from '../middleware/validation';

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
    const { firstName, lastName, email, phone, amount, frequency, program, message } = req.body;

    if (!firstName || !lastName || !email || !amount) {
      res.status(400).json({ success: false, error: 'Required fields: firstName, lastName, email, amount' });
      return;
    }

    if (!isValidEmail(email)) {
      res.status(400).json({ success: false, error: 'Please provide a valid email address' });
      return;
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount < 1) {
      res.status(400).json({ success: false, error: 'Amount must be a number of at least 1' });
      return;
    }

    const donation = new Donation({
      firstName, lastName, email, phone, amount: numericAmount, frequency, program, message,
      status: 'pending',
      userId: req.user?._id || undefined,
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

/* -------------------------------------------------------------------------- */
/*        GET /api/donate — Get all donations (admin only)                    */
/* -------------------------------------------------------------------------- */
router.get('/', adminAuthMiddleware, async (_req: Request, res: Response): Promise<void> => {
  try {
    const donations = await Donation.find().sort({ createdAt: -1 });
    res.json({ success: true, data: donations });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch donations' });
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

    // Category-wise breakdown (for pie chart)
    const categoryBreakdown = await Donation.aggregate([
      { $match: { status: { $in: ['completed', 'pending'] } } },
      {
        $group: {
          _id: { $ifNull: ['$program', 'General Fund'] },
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
      .select('firstName lastName email amount program frequency status createdAt')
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

export default router;
