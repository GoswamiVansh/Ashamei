import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import multer from 'multer';
import type { RequestHandler } from 'express';
import env from './env';
export const uploadDir = env.uploadDir;
fs.mkdirSync(uploadDir, { recursive: true });
const types: Record<string, string> = {
  'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/avif': '.avif',
  'video/mp4': '.mp4', 'video/webm': '.webm', 'video/quicktime': '.mov', 'application/pdf': '.pdf',
};
export async function validateUploadedFile(file: Express.Multer.File) {
  const handle = await fs.promises.open(file.path, 'r');
  const bytes = Buffer.alloc(32);
  try { await handle.read(bytes, 0, bytes.length, 0); } finally { await handle.close(); }
  const ascii = bytes.toString('ascii');
  const valid: Record<string, boolean> = {
    'image/jpeg': bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])),
    'image/png': bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    'image/gif': /^GIF8[79]a/.test(ascii),
    'image/webp': ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP',
    'image/avif': ascii.slice(4, 8) === 'ftyp' && /avif|avis/.test(ascii.slice(8)),
    'video/mp4': ascii.slice(4, 8) === 'ftyp',
    'video/quicktime': ascii.slice(4, 8) === 'ftyp' || ascii.slice(4, 8) === 'moov',
    'video/webm': bytes.subarray(0, 4).equals(Buffer.from([26, 69, 223, 163])),
    'application/pdf': ascii.startsWith('%PDF-'),
  };
  if (!valid[file.mimetype]) throw new Error('Unsupported file type: contents do not match the declared format.');
}
export const createUploader = (prefix = '', imagesOnly = false, maxFiles = 5) => {
  const maxFileSize = imagesOnly ? Math.min(env.maxUploadBytes, 5 * 1024 * 1024) : env.maxUploadBytes;
  const uploader = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, uploadDir),
      filename: (_req, file, cb) => cb(null, prefix + randomUUID() + types[file.mimetype]),
    }),
    limits: { fileSize: maxFileSize, files: maxFiles, fields: 50, parts: 55 + maxFiles },
    fileFilter: (_req, file, cb) => {
      if (!types[file.mimetype] || (imagesOnly && !file.mimetype.startsWith('image/'))) return cb(new Error('Unsupported file type: ' + file.mimetype));
      cb(null, true);
    },
  });
  const validated = (middleware: RequestHandler): RequestHandler => (req, res, next) => {
    middleware(req, res, async error => {
      if (error) {
        if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
          Object.assign(error, { maxFileSize });
        }
        return next(error);
      }
      const files = req.file ? [req.file] : Object.values(req.files || {}).flat() as Express.Multer.File[];
      const cleanup = () => Promise.all(files.map(file => fs.promises.unlink(file.path).catch(() => { })));
      res.once('finish', () => { if (res.statusCode >= 400) void cleanup(); });
      try { await Promise.all(files.map(validateUploadedFile)); next(); }
      catch (error) { await cleanup(); next(error); }
    });
  };
  return { single: (field: string) => validated(uploader.single(field)), fields: (fields: multer.Field[]) => validated(uploader.fields(fields)) };
};
export const upload = createUploader();
export default upload;
