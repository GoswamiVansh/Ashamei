import { Router, Request, Response } from 'express';
import Reel from '../models/Reel';
import { isDbConnected } from '../config/db';

const router = Router();
// Keep the main worktree's public field allowlist, including displayed view counts.
const PUBLIC_REEL_FIELDS = ['_id', 'title', 'category', 'location', 'thumbnailUrl', 'videoUrl', 'externalLink', 'views'];

// Public reads use the same persisted records as /api/admin/reels.
router.get('/', async (req: Request, res: Response) => {
  if (!isDbConnected()) return res.status(503).json({ success: false, message: 'Content is temporarily unavailable.' });
  const requested = parseInt(String(req.query.limit ?? ''), 10);
  const limit = Number.isFinite(requested) && requested > 0 ? Math.min(requested, 50) : 20;
  try {
    const reels = await Reel.find().sort({ createdAt: -1 }).limit(limit).select(PUBLIC_REEL_FIELDS.join(' ')).lean();
    return res.json({ success: true, data: reels });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to load reels' });
  }
});
export default router;
