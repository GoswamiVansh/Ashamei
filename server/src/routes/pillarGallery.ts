import fs from 'fs';
import path from 'path';
import { Router, Request, Response, NextFunction } from 'express';
import PillarGallery, { MAX_GALLERY_PHOTOS, isGalleryImageUrl, type IPillarGalleryPhoto } from '../models/PillarGallery';
import { adminAuthMiddleware } from '../middlewares/authMiddleware';
import { createUploader, uploadDir } from '../config/upload';
import { isDbConnected } from '../config/db';
import { pillarSlugs } from './programs';

/** New photos accepted in a single save; the gallery itself can hold more. */
const MAX_NEW_PHOTOS = 12;
const upload = createUploader('gallery-', true, MAX_NEW_PHOTOS);
const router = Router();

class GalleryInputError extends Error {}

const requirePillar = (req: Request, res: Response, next: NextFunction) => {
  if (!pillarSlugs.includes(req.params.slug)) return res.status(404).json({ success: false, message: 'Pillar not found' });
  next();
};

const requireDb = (_req: Request, res: Response, next: NextFunction) => {
  if (!isDbConnected()) return res.status(503).json({ success: false, message: 'Database unavailable — the gallery cannot be changed right now.' });
  next();
};

const galleryResponse = (pillar: string, images: IPillarGalleryPhoto[] | null) => ({
  success: true,
  // `customized: false` tells the site to show its default field photos.
  data: { pillar, images: images || [], customized: images !== null },
});

/** Deletes photos this route uploaded once no gallery shows them any more. */
const removeUnusedUploads = async (urls: string[]) => {
  for (const url of new Set(urls)) {
    const name = /^\/uploads\/(gallery-[a-f0-9-]{36}\.[a-z]+)$/.exec(url)?.[1];
    if (!name || await PillarGallery.exists({ 'images.url': url })) continue;
    await fs.promises.unlink(path.join(uploadDir, name)).catch(() => { });
  }
};

/**
 * `images` is a JSON list of the gallery in display order. Each entry either
 * keeps a URL (`{ url, alt }`) or names a file from this request by its index
 * among the `photos` uploads (`{ upload, alt }`).
 */
const parsePhotos = (raw: unknown, files: Express.Multer.File[]): IPillarGalleryPhoto[] => {
  let entries: unknown;
  try { entries = JSON.parse(String(raw ?? '')); } catch { throw new GalleryInputError('Gallery data must be valid JSON.'); }
  if (!Array.isArray(entries)) throw new GalleryInputError('Gallery data must be a list of photos.');
  if (entries.length > MAX_GALLERY_PHOTOS) throw new GalleryInputError(`A gallery can hold up to ${MAX_GALLERY_PHOTOS} photos.`);
  return entries.map((entry, index) => {
    const { url, upload: uploadIndex, alt } = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
    let resolved = '';
    if (uploadIndex !== undefined) {
      const file = Number.isInteger(uploadIndex) ? files[uploadIndex as number] : undefined;
      if (!file) throw new GalleryInputError(`Photo ${index + 1} refers to a missing upload.`);
      resolved = `/uploads/${file.filename}`;
    } else if (typeof url === 'string' && isGalleryImageUrl(url.trim())) {
      resolved = url.trim();
    }
    if (!resolved) throw new GalleryInputError(`Photo ${index + 1} needs an uploaded image or a valid http(s) URL.`);
    if (alt !== undefined && typeof alt !== 'string') throw new GalleryInputError(`Photo ${index + 1} has an invalid description.`);
    return { url: resolved, alt: (alt || '').trim().slice(0, 200) };
  });
};

/* -------------------------------------------------------------------------- */
/*          GET /api/pillar-galleries/:slug — Public gallery for a pillar      */
/* -------------------------------------------------------------------------- */
router.get('/:slug', requirePillar, async (req: Request, res: Response) => {
  // Without the database the site falls back to its defaults, as the blog banner does.
  if (!isDbConnected()) return res.json(galleryResponse(req.params.slug, null));
  try {
    const gallery = await PillarGallery.findOne({ pillar: req.params.slug }).lean<{ images: IPillarGalleryPhoto[] } | null>();
    return res.json(galleryResponse(req.params.slug, gallery ? gallery.images : null));
  } catch {
    return res.status(500).json({ success: false, message: 'Could not load the gallery' });
  }
});

/* -------------------------------------------------------------------------- */
/*       PUT /api/pillar-galleries/:slug — Replace a pillar gallery (admin)    */
/* -------------------------------------------------------------------------- */
router.put(
  '/:slug',
  adminAuthMiddleware,
  requirePillar,
  requireDb,
  upload.fields([{ name: 'photos', maxCount: MAX_NEW_PHOTOS }]),
  async (req: Request, res: Response) => {
    try {
      const files = (req.files as Record<string, Express.Multer.File[]> | undefined)?.photos || [];
      const images = parsePhotos(req.body.images, files);
      const previous = await PillarGallery.findOneAndUpdate(
        { pillar: req.params.slug },
        { $set: { images } },
        { new: false, upsert: true, setDefaultsOnInsert: true, runValidators: true }
      ).lean<{ images: IPillarGalleryPhoto[] } | null>();

      // Files sent but not placed in the gallery, and photos the admin removed.
      const kept = new Set(images.map(image => image.url));
      const orphaned = files.map(file => `/uploads/${file.filename}`).concat((previous?.images || []).map(image => image.url));
      await removeUnusedUploads(orphaned.filter(url => !kept.has(url)));

      return res.json(galleryResponse(req.params.slug, images));
    } catch (error) {
      if (error instanceof GalleryInputError) return res.status(400).json({ success: false, message: error.message });
      if (error instanceof Error && error.name === 'ValidationError') return res.status(400).json({ success: false, message: 'Please check the gallery photos and descriptions.' });
      console.error('❌ pillar gallery save failed:', error);
      return res.status(500).json({ success: false, message: 'Could not save the gallery' });
    }
  }
);

/* -------------------------------------------------------------------------- */
/*   DELETE /api/pillar-galleries/:slug — Restore the default photos (admin)   */
/* -------------------------------------------------------------------------- */
router.delete('/:slug', adminAuthMiddleware, requirePillar, requireDb, async (req: Request, res: Response) => {
  try {
    const removed = await PillarGallery.findOneAndDelete({ pillar: req.params.slug }).lean<{ images: IPillarGalleryPhoto[] } | null>();
    await removeUnusedUploads((removed?.images || []).map(image => image.url));
    return res.json(galleryResponse(req.params.slug, null));
  } catch (error) {
    console.error('❌ pillar gallery reset failed:', error);
    return res.status(500).json({ success: false, message: 'Could not restore the default gallery' });
  }
});

export default router;
