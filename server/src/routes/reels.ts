import { Router, Request, Response } from 'express';
import Reel from '../models/Reel';
import { isDbConnected } from '../config/db';
import { getFallbackReels } from './admin';

const router = Router();

/** Only what the homepage carousel renders leaves the server. */
const PUBLIC_REEL_FIELDS = ['_id', 'title', 'category', 'location', 'thumbnailUrl', 'videoUrl', 'externalLink'] as const;

const toPublicReel = (reel: Record<string, any>) =>
  Object.fromEntries(PUBLIC_REEL_FIELDS.map((field) => [field, reel[field]]));

/* -------------------------------------------------------------------------- */
/*            GET /api/reels — Public, read-only reels for the homepage       */
/* -------------------------------------------------------------------------- */
// Creating, editing and deleting reels stays under /api/admin/reels.
router.get('/', async (_req: Request, res: Response) => {
  try {
    if (isDbConnected()) {
      const reels = await Reel.find().sort({ createdAt: -1 }).select(PUBLIC_REEL_FIELDS.join(' ')).lean();
      return res.json({ success: true, data: reels });
    }
  } catch {
    // Fall through to the in-memory list, as the admin listing does.
  }
  return res.json({ success: true, data: getFallbackReels().map(toPublicReel) });
});

export default router;
