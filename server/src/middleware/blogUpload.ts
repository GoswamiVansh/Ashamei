import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import multer from 'multer';
import type { Request, RequestHandler } from 'express';
import { uploadDir, validateUploadedFile } from '../config/upload';

export interface BlogAttachment { key: string; name: string; size: number }
export class BlogMediaError extends Error {}
// Dotfiles are denied by the public uploads route. PDFs are served only through
// the approved story's download endpoint, including while a story is pending.
export const storyDocumentDir = path.join(uploadDir, '.story-documents');
fs.mkdirSync(storyDocumentDir, { recursive: true });

const imageTypes: Record<string, string> = {
  'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp',
};
const multipart = multer({
  storage: multer.diskStorage({
    destination: (_req, file, cb) => cb(null, file.fieldname === 'attachments' ? storyDocumentDir : uploadDir),
    filename: (_req, file, cb) => cb(null, `${randomUUID()}${file.fieldname === 'attachments' ? '.pdf' : imageTypes[file.mimetype]}`),
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 5, fields: 50, parts: 60 },
  fileFilter: (_req, file, cb) => {
    const valid = file.fieldname === 'attachments'
      ? file.mimetype === 'application/pdf' && /\.pdf$/i.test(file.originalname)
      : file.fieldname === 'document' && Boolean(imageTypes[file.mimetype]);
    if (!valid) return cb(new Error('Unsupported file type: use PDF attachments and JPEG, PNG, or WebP cover images.'));
    cb(null, true);
  },
}).fields([{ name: 'document', maxCount: 1 }, { name: 'attachments', maxCount: 4 }]);

export const blogUpload: RequestHandler = (req, res, next) => {
  multipart(req, res, async error => {
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ success: false, message: 'Each story upload must be 10 MB or smaller.' });
      return;
    }
    if (error) return next(error);
    const files = (req.files || {}) as Record<string, Express.Multer.File[]>;
    res.once('finish', () => {
      if (res.statusCode >= 400) {
        void Promise.all(Object.values(files).flat().map(file => fs.promises.unlink(file.path).catch(() => {})));
      }
    });
    try {
      await Promise.all((files.document || []).map(validateUploadedFile));
      for (const file of files.attachments || []) {
        const handle = await fs.promises.open(file.path, 'r');
        try {
          const signature = Buffer.alloc(5);
          await handle.read(signature, 0, 5, 0);
          if (signature.toString('ascii') !== '%PDF-') throw new Error('Unsupported file type: attachment is not a PDF.');
        } finally { await handle.close(); }
      }
      next();
    } catch (error) {
      await Promise.all(Object.values(files).flat().map(file => fs.promises.unlink(file.path).catch(() => {})));
      next(error);
    }
  });
};

export function getBlogMedia(req: Request, existing: BlogAttachment[] = []): {
  attachments: BlogAttachment[];
  featuredImage?: { url: string; key: string } | null;
} {
  const files = (req.files || {}) as Record<string, Express.Multer.File[]>;
  const removeFeaturedImage = req.body.removeFeaturedImage;
  if (removeFeaturedImage !== undefined && typeof removeFeaturedImage !== 'boolean') {
    throw new BlogMediaError('removeFeaturedImage must be a boolean.');
  }
  let retained = existing;
  if (req.body.retainedAttachmentKeys !== undefined) {
    const keys = req.body.retainedAttachmentKeys;
    if (!Array.isArray(keys) || keys.some(key => typeof key !== 'string' || !existing.some(item => item.key === key))) {
      throw new BlogMediaError('Invalid retained PDF attachments.');
    }
    retained = existing.filter(item => keys.includes(item.key));
  }
  const attachments = [...retained, ...(files.attachments || []).map(file => ({
    key: file.filename,
    name: path.basename(file.originalname).replace(/[\x00-\x1f\x7f]/g, '').slice(0, 180),
    size: file.size,
  }))];
  if (attachments.length > 4) throw new BlogMediaError('A story can contain up to four PDF attachments.');
  const cover = files.document?.[0];
  return {
    attachments,
    // Omitting the flag preserves the current cover; a new upload wins over
    // removal when the editor replaces an image in the same save.
    ...(cover ? { featuredImage: { url: `/uploads/${cover.filename}`, key: cover.filename } }
      : removeFeaturedImage ? { featuredImage: null } : {}),
  };
}
