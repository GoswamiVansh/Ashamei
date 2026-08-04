import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import BlogBanner from '../models/BlogBanner';
import { adminAuthMiddleware } from '../middlewares/authMiddleware';

const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => cb(null, `banner-${Date.now()}-${file.originalname}`),
});
const upload = multer({ storage });

const router = Router();

const isDbConnected = () => mongoose.connection.readyState === 1;

/** Shipped defaults — used until an admin uploads their own artwork. */
export const DEFAULT_BANNER = {
  backgroundImage:
    'https://images.unsplash.com/photo-1497486751825-1233686d5d80?auto=format&fit=crop&w=1600&q=80',
  // Portrait crop — the main slot renders 3:4.
  mainImage:
    'https://images.unsplash.com/photo-1594708767771-a7502209ff51?auto=format&fit=crop&w=900&h=1200&q=80',
  sideImageOne:
    'https://images.unsplash.com/photo-1509099836639-18ba1795216d?auto=format&fit=crop&w=700&q=80',
  sideImageTwo:
    'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=700&q=80',
};

const BANNER_FIELDS = ['backgroundImage', 'mainImage', 'sideImageOne', 'sideImageTwo'] as const;
type BannerField = (typeof BANNER_FIELDS)[number];

/** In-memory fallback so the banner still works with MongoDB disconnected. */
let inMemoryBanner = { ...DEFAULT_BANNER };

const withDefaults = (banner: Partial<Record<BannerField, string>> | null) =>
  BANNER_FIELDS.reduce(
    (acc, field) => ({ ...acc, [field]: banner?.[field] || DEFAULT_BANNER[field] }),
    {} as Record<BannerField, string>
  );

/* -------------------------------------------------------------------------- */
/*              GET /api/blog-banner — Public banner configuration            */
/* -------------------------------------------------------------------------- */
router.get('/', async (_req: Request, res: Response) => {
  try {
    if (!isDbConnected()) {
      return res.json({ success: true, data: withDefaults(inMemoryBanner) });
    }
    const banner = await BlogBanner.findOne({ key: 'blog-banner' }).lean();
    return res.json({ success: true, data: withDefaults(banner as any) });
  } catch {
    return res.json({ success: true, data: withDefaults(inMemoryBanner) });
  }
});

/* -------------------------------------------------------------------------- */
/*            PUT /api/blog-banner — Replace banner imagery (admin)           */
/* -------------------------------------------------------------------------- */
router.put(
  '/',
  adminAuthMiddleware,
  upload.fields(BANNER_FIELDS.map((name) => ({ name, maxCount: 1 }))),
  async (req: Request, res: Response) => {
    try {
      const files = req.files as Record<string, Express.Multer.File[]> | undefined;
      const updates: Partial<Record<BannerField, string>> = {};

      for (const field of BANNER_FIELDS) {
        // An uploaded file always wins; otherwise accept a pasted external URL.
        if (files?.[field]?.[0]) {
          updates[field] = `/uploads/${files[field][0].filename}`;
        } else if (typeof req.body[field] === 'string' && req.body[field].trim()) {
          updates[field] = req.body[field].trim();
        }
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ success: false, message: 'No banner images provided' });
      }

      if (!isDbConnected()) {
        inMemoryBanner = { ...inMemoryBanner, ...updates };
        return res.json({ success: true, data: withDefaults(inMemoryBanner) });
      }

      const banner = await BlogBanner.findOneAndUpdate(
        { key: 'blog-banner' },
        { $set: updates },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      ).lean();

      return res.json({ success: true, data: withDefaults(banner as any) });
    } catch (error: any) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
);

/* -------------------------------------------------------------------------- */
/*        DELETE /api/blog-banner — Restore the shipped default imagery       */
/* -------------------------------------------------------------------------- */
router.delete('/', adminAuthMiddleware, async (_req: Request, res: Response) => {
  try {
    inMemoryBanner = { ...DEFAULT_BANNER };
    if (isDbConnected()) {
      await BlogBanner.findOneAndUpdate(
        { key: 'blog-banner' },
        { $set: DEFAULT_BANNER },
        { upsert: true }
      );
    }
    return res.json({ success: true, data: { ...DEFAULT_BANNER } });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
