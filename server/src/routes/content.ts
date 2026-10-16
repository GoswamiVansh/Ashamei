import { Router, Request, Response } from 'express';
import Reel from '../models/Reel';
import Review from '../models/Review';
import Resource from '../models/Resource';
import { isDbConnected } from '../config/db';

/**
 * Read-only public views of the content the admin panel manages.
 *
 * These exist because the public site needs to render admin-curated content
 * without an admin session — pointing a public page at `/api/admin/*` returns
 * 401 for every visitor and silently falls back to placeholder data.
 */
const router = Router();

const requireDb = (res: Response): boolean => {
  if (isDbConnected()) return true;
  res.status(503).json({ success: false, message: 'Content is temporarily unavailable.' });
  return false;
};

/** Cap list sizes so a public endpoint can never be used to dump the collection. */
const parseLimit = (raw: unknown, fallback: number, max: number): number => {
  const n = parseInt(String(raw ?? ''), 10);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.min(n, max);
};

// GET /api/reels — field video dispatches shown on the home page
router.get('/reels', async (req: Request, res: Response) => {
  if (!requireDb(res)) return;
  try {
    const reels = await Reel.find()
      .sort({ createdAt: -1 })
      .limit(parseLimit(req.query.limit, 20, 50))
      .lean();
    res.json({ success: true, data: reels });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to load reels' });
  }
});

// GET /api/reviews — community testimonials
router.get('/reviews', async (req: Request, res: Response) => {
  if (!requireDb(res)) return;
  try {
    const reviews = await Review.find()
      .sort({ createdAt: -1 })
      .limit(parseLimit(req.query.limit, 20, 50))
      .lean();
    res.json({ success: true, data: reviews });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to load reviews' });
  }
});

// GET /api/resources — press coverage, awards, reports and policies
router.get('/resources', async (req: Request, res: Response) => {
  if (!requireDb(res)) return;
  try {
    const query: Record<string, unknown> = {};
    if (typeof req.query.type === 'string' && req.query.type) {
      query.resourceType = req.query.type;
    }
    const resources = await Resource.find(query)
      .sort({ createdAt: -1 })
      .limit(parseLimit(req.query.limit, 50, 100))
      .lean();
    res.json({ success: true, data: resources });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to load resources' });
  }
});

export default router;
