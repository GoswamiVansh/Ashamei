import fs from 'fs';
import path from 'path';
import multer from 'multer';
import type { Request } from 'express';
import env from './env';

export const uploadDir = env.uploadDir;

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

/**
 * `file.originalname` is attacker-controlled: it can contain path separators,
 * null bytes, or a second extension. Keep only the basename, strip anything
 * that is not a safe filename character, and cap the length.
 */
const safeName = (originalname: string): string => {
  const base = path.basename(originalname || 'file');
  const ext = path.extname(base).slice(0, 10).replace(/[^a-zA-Z0-9.]/g, '');
  const stem = path
    .basename(base, path.extname(base))
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60);
  return `${stem || 'file'}${ext}`;
};

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'application/pdf',
]);

/**
 * SVG is deliberately excluded: it is served from our own origin by
 * express.static, so a crafted SVG becomes stored XSS against the admin session.
 */
const fileFilter: multer.Options['fileFilter'] = (_req, file, cb) => {
  if (ALLOWED_MIME.has(file.mimetype)) {
    return cb(null, true);
  }
  cb(new Error(`Unsupported file type: ${file.mimetype}`));
};

const storage = multer.diskStorage({
  destination: (_req: Request, _file, cb) => cb(null, uploadDir),
  filename: (_req: Request, file, cb) =>
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName(file.originalname)}`),
});

/** Shared, size- and type-limited uploader. Use this everywhere — never a bare multer(). */
export const createUploader = (prefix = '') =>
  multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, uploadDir),
      filename: (_req, file, cb) =>
        cb(
          null,
          `${prefix}${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName(file.originalname)}`
        ),
    }),
    limits: {
      fileSize: env.maxUploadBytes,
      files: 5,
      fields: 50,
      parts: 60,
    },
    fileFilter,
  });

export const upload = multer({
  storage,
  limits: { fileSize: env.maxUploadBytes, files: 5, fields: 50, parts: 60 },
  fileFilter,
});

export default upload;
