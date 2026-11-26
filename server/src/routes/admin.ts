import fs from 'fs';
import path from 'path';
import { Router, Request, Response, NextFunction } from 'express';
import Reel from '../models/Reel';
import Resource from '../models/Resource';
import Review from '../models/Review';
import Blog, { StatusEnum } from '../models/Blog';
import Comment from '../models/Comment';
import { adminAuthMiddleware } from '../middlewares/authMiddleware';
import upload, { createUploader, uploadDir } from '../config/upload';
import { blogUpload, getBlogMedia, BlogMediaError } from '../middleware/blogUpload';
import { escapeRegex } from '../middleware/security';
import { validateObjectId } from '../middleware/validation';
import { isDbConnected } from '../config/db';
import { sanitizeRichText, sanitizeBlogForRead } from '../utils/sanitizeHtml';
import { notifyNewBlogIfNeeded } from '../utils/notifications';

import { downloadBlogAttachment } from './blogAttachment';

const router = Router();

/**
 * Every route below reads or writes real records. When Mongo is unreachable the
 * only honest answer is 503 — an admin panel that quietly renders placeholder
 * content during an outage invites edits that are silently discarded.
 */
const requireDb = (_req: Request, res: Response, next: NextFunction) => {
  if (!isDbConnected()) {
    return res.status(503).json({
      success: false,
      message: 'Database unavailable — admin content cannot be read or changed right now.',
    });
  }
  next();
};

router.use(adminAuthMiddleware, requireDb);
router.get('/blogs/:blogId/attachments/:key', downloadBlogAttachment(true));

/** Routes differ only in model and payload shape, so the failure path is shared. */
const fail = (res: Response, error: unknown, action: string) => {
  if (error instanceof BlogMediaError) return res.status(400).json({ success: false, message: error.message });
  if (error && typeof error === 'object' && 'code' in error && error.code === 11000) return res.status(409).json({ success: false, message: 'That slug is already in use. Please choose another.' });
  if (error instanceof Error && ['ValidationError', 'CastError'].includes(error.name)) return res.status(400).json({ success: false, message: 'Please check the supplied fields.' });
  console.error(`❌ admin ${action} failed:`, error);
  return res.status(500).json({ success: false, message: `Failed to ${action}` });
};

const pick = (body: Record<string, unknown>, fields: string[]) =>
  Object.fromEntries(fields.filter(key => Object.prototype.hasOwnProperty.call(body, key)).map(key => [key, body[key]]));

const validateRequiredText = (body: Record<string, unknown>, fields: string[], creating = false) => {
  for (const field of fields) {
    if (!creating && !Object.prototype.hasOwnProperty.call(body, field)) continue;
    if (typeof body[field] !== 'string' || !(body[field] as string).trim()) {
      throw new BlogMediaError(`${field} must contain text.`);
    }
  }
};

const getReelFiles = (req: Request) => {
  const files = req.files as Record<string, Express.Multer.File[]> | undefined;
  if (files?.thumbnailFile?.some(file => !file.mimetype.startsWith('image/'))) throw new BlogMediaError('A reel thumbnail must be an image.');
  if (files?.videoFile?.some(file => !file.mimetype.startsWith('video/'))) throw new BlogMediaError('A reel video must be a video file.');
  return files;
};




/* ========================================================================== */
/*                                REELS CRUD                                  */
/* ========================================================================== */
router.get('/reels', async (_req: Request, res: Response) => {
  try {
    const reels = await Reel.find().sort({ createdAt: -1 });
    return res.json({ success: true, data: reels });
  } catch (error) {
    return fail(res, error, 'load reels');
  }
});

router.post(
  '/reels',
  upload.fields([{ name: 'videoFile', maxCount: 1 }, { name: 'thumbnailFile', maxCount: 1 }]),
  async (req: Request, res: Response) => {
    try {
      const { title, category, location, views, videoLink } = req.body;
      let { thumbnailUrl, videoUrl } = req.body;
      const files = getReelFiles(req);
      validateRequiredText(req.body, ['title'], true);

      if (!title) {
        return res.status(400).json({ success: false, message: 'Title is required' });
      }

      if (files?.['thumbnailFile']) {
        thumbnailUrl = `/uploads/${files['thumbnailFile'][0].filename}`;
      }
      if (files?.['videoFile']) {
        videoUrl = `/uploads/${files['videoFile'][0].filename}`;
      }

      const newReel = await Reel.create({
        title,
        category,
        location,
        thumbnailUrl,
        videoUrl,
        externalLink: videoLink || '',
        views,
      });
      return res.status(201).json({ success: true, data: newReel });
    } catch (error) {
      return fail(res, error, 'create reel');
    }
  }
);

router.put(
  '/reels/:id',
  validateObjectId('id'),
  upload.fields([{ name: 'videoFile', maxCount: 1 }, { name: 'thumbnailFile', maxCount: 1 }]),
  async (req: Request, res: Response) => {
    try {
      const updateData = pick(req.body, ['title', 'category', 'location', 'thumbnailUrl', 'videoUrl', 'externalLink', 'views']);
      const files = getReelFiles(req);
      validateRequiredText(req.body, ['title']);

      if (files?.['thumbnailFile']) {
        updateData.thumbnailUrl = `/uploads/${files['thumbnailFile'][0].filename}`;
      }
      if (files?.['videoFile']) {
        updateData.videoUrl = `/uploads/${files['videoFile'][0].filename}`;
      }
      if (req.body.videoLink !== undefined) {
        updateData.externalLink = req.body.videoLink;
      }

      const updated = await Reel.findByIdAndUpdate(req.params.id, { $set: updateData }, { new: true, runValidators: true });
      if (!updated) return res.status(404).json({ success: false, message: 'Reel not found' });
      return res.json({ success: true, data: updated });
    } catch (error) {
      return fail(res, error, 'update reel');
    }
  }
);

router.delete('/reels/:id', validateObjectId('id'), async (req: Request, res: Response) => {
  try {
    const deleted = await Reel.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Reel not found' });
    return res.json({ success: true, message: 'Reel deleted successfully' });
  } catch (error) {
    return fail(res, error, 'delete reel');
  }
});

/* ========================================================================== */
/*                              RESOURCES CRUD                                */
/* ========================================================================== */
router.get('/resources', async (_req: Request, res: Response) => {
  try {
    const resources = await Resource.find().sort({ createdAt: -1 });
    return res.json({ success: true, data: resources });
  } catch (error) {
    return fail(res, error, 'load resources');
  }
});

// Resource documents are PDFs. The upload route accepts JSON too, so linked
// documents keep working without a file.
const resourceUpload = createUploader('doc-');

const getResourceDocument = (req: Request) => {
  if (!req.file) return undefined;
  if (req.file.mimetype !== 'application/pdf') throw new BlogMediaError('Resource documents must be PDF files.');
  return { fileUrl: `/uploads/${req.file.filename}`, fileName: req.file.originalname.slice(0, 200) };
};

/** Deletes a PDF this route uploaded once no resource links to it any more. */
const removeUnusedDocument = async (url?: string) => {
  const name = /^\/uploads\/(doc-[a-f0-9-]{36}\.pdf)$/.exec(url || '')?.[1];
  if (!name || await Resource.exists({ fileUrl: url })) return;
  await fs.promises.unlink(path.join(uploadDir, name)).catch(() => { });
};

router.post('/resources', resourceUpload.single('documentFile'), async (req: Request, res: Response) => {
  try {
    validateRequiredText(req.body, ['title'], true);
    const { title, resourceType, dateOrYear, summaryOrDescription, categoryOrTier, outletOrSource, externalUrl, fileUrl } = req.body;

    if (!title) {
      return res.status(400).json({ success: false, message: 'Title is required' });
    }

    const newRes = await Resource.create({
      title, resourceType, dateOrYear, summaryOrDescription, categoryOrTier, outletOrSource, externalUrl, fileUrl,
      ...getResourceDocument(req),
    });
    return res.status(201).json({ success: true, data: newRes });
  } catch (error) {
    return fail(res, error, 'create resource');
  }
});

router.put('/resources/:id', validateObjectId('id'), resourceUpload.single('documentFile'), async (req: Request, res: Response) => {
  try {
    validateRequiredText(req.body, ['title']);
    const updateData = pick(req.body, ['title', 'resourceType', 'dateOrYear', 'summaryOrDescription', 'categoryOrTier', 'outletOrSource', 'externalUrl', 'fileUrl']);
    const document = getResourceDocument(req);
    const existing = await Resource.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Resource not found' });
    if (document) Object.assign(updateData, document);
    // A pasted link or a removed document no longer has an uploaded file name.
    else if ('fileUrl' in updateData && updateData.fileUrl !== existing.fileUrl) updateData.fileName = '';

    const updated = await Resource.findByIdAndUpdate(req.params.id, { $set: updateData }, { new: true, runValidators: true });
    if (!updated) return res.status(404).json({ success: false, message: 'Resource not found' });
    if (existing.fileUrl !== updated.fileUrl) await removeUnusedDocument(existing.fileUrl);
    return res.json({ success: true, data: updated });
  } catch (error) {
    return fail(res, error, 'update resource');
  }
});

router.delete('/resources/:id', validateObjectId('id'), async (req: Request, res: Response) => {
  try {
    const deleted = await Resource.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Resource not found' });
    await removeUnusedDocument(deleted.fileUrl);
    return res.json({ success: true, message: 'Resource deleted successfully' });
  } catch (error) {
    return fail(res, error, 'delete resource');
  }
});

/* ========================================================================== */
/*                                REVIEWS CRUD                                */
/* ========================================================================== */
router.get('/reviews', async (_req: Request, res: Response) => {
  try {
    const reviews = await Review.find().sort({ createdAt: -1 });
    return res.json({ success: true, data: reviews });
  } catch (error) {
    return fail(res, error, 'load reviews');
  }
});

router.post('/reviews', async (req: Request, res: Response) => {
  try {
    validateRequiredText(req.body, ['name', 'comment'], true);
    const { name, role, organization, location, comment, rating, avatarUrl } = req.body;

    if (!name || !comment) {
      return res.status(400).json({ success: false, message: 'Name and comment are required' });
    }

    const newRev = await Review.create({
      name, role, organization, location, comment, rating: rating === undefined ? 5 : rating, avatarUrl,
    });
    return res.status(201).json({ success: true, data: newRev });
  } catch (error) {
    return fail(res, error, 'create review');
  }
});

router.put('/reviews/:id', validateObjectId('id'), async (req: Request, res: Response) => {
  try {
    validateRequiredText(req.body, ['name', 'comment']);
    const updated = await Review.findByIdAndUpdate(req.params.id, { $set: pick(req.body, ['name', 'role', 'organization', 'location', 'comment', 'rating', 'avatarUrl']) }, { new: true, runValidators: true });
    if (!updated) return res.status(404).json({ success: false, message: 'Review not found' });
    return res.json({ success: true, data: updated });
  } catch (error) {
    return fail(res, error, 'update review');
  }
});

router.delete('/reviews/:id', validateObjectId('id'), async (req: Request, res: Response) => {
  try {
    const deleted = await Review.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Review not found' });
    return res.json({ success: true, message: 'Review deleted successfully' });
  } catch (error) {
    return fail(res, error, 'delete review');
  }
});

/* ========================================================================== */
/*                                 BLOGS CRUD                                 */
/* ========================================================================== */

/** The blog editor posts FormData with the record packed into a `data` JSON field. */
const parseBodyData = (req: Request) => {
  if (req.body.data !== undefined) {
    try {
      const parsed = JSON.parse(req.body.data);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Expected an object');
      req.body = { ...req.body, ...parsed };
    } catch {
      throw new BlogMediaError('Story data must be a valid JSON object.');
    }
  }
  delete req.body.data;
};

const parseTags = (tags: unknown): string[] | undefined => {
  if (Array.isArray(tags)) return tags.map(String);
  if (typeof tags !== 'string') return undefined;
  try {
    const parsed = JSON.parse(tags);
    return Array.isArray(parsed) ? parsed.map(String) : undefined;
  } catch {
    return tags.split(',').map((t) => t.trim()).filter(Boolean);
  }
};

const slugify = (title: string): string =>
  (title || 'untitled').toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '');

// GET /api/admin/blogs — List all blogs (all statuses) with pagination/search
router.get('/blogs', async (req: Request, res: Response) => {
  try {
    const { search, category, status, featured, impactPillar, tags, page = '1', limit = '10' } = req.query;

    const query: Record<string, unknown> = {};

    // Admin sees everything except soft-deleted records by default.
    if (status) {
      const statuses = String(status).split(',').filter(Boolean);
      query.status = statuses.length === 1 ? statuses[0] : { $in: statuses };
    } else {
      query.status = { $in: [StatusEnum.Approved, StatusEnum.Pending, StatusEnum.Draft, StatusEnum.Rejected] };
    }

    if (category) {
      const cats = String(category).split(',').filter(Boolean);
      if (cats.length) query.category = { $in: cats };
    }

    if (impactPillar) query.impactPillar = impactPillar as string;
    if (featured) query.isFeatured = String(featured) === 'true';

    if (tags) {
      const tagList = String(tags).split(',').filter(Boolean);
      if (tagList.length) query.tags = { $in: tagList };
    }

    if (search) {
      const searchRegex = new RegExp(escapeRegex(search as string), 'i');
      query.$or = [{ title: { $regex: searchRegex } }, { tags: { $in: [searchRegex] } }];
    }

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.max(1, Math.min(50, parseInt(limit as string, 10) || 10));

    const [blogs, total] = await Promise.all([
      Blog.find(query)
        .populate('author', 'fullname picture')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Blog.countDocuments(query),
    ]);

    return res.json({ data: blogs.map(sanitizeBlogForRead), meta: { total, page: pageNum, limit: limitNum } });
  } catch (error) {
    return fail(res, error, 'load blogs');
  }
});

// POST /api/admin/blogs — Create blog with FormData (JSON 'data' + file upload)
router.post('/blogs', blogUpload, async (req: Request, res: Response) => {
  try {
    parseBodyData(req);
    validateRequiredText(req.body, ['title', 'category', 'content'], true);

    const { title, category, content, impactPillar, excerpt, metaDescription } = req.body;
    let { slug, status: blogStatus } = req.body;

    if (!title) {
      return res.status(400).json({ success: false, message: 'Title is required' });
    }

    if (!slug) slug = slugify(title);
    if (await Blog.findOne({ slug })) slug += '-' + Date.now();

    const newBlog = await Blog.create({
      title,
      slug,
      category,
      // Admin-authored HTML is sanitised too — the editor is not a trust boundary.
      content: sanitizeRichText(content),
      impactPillar: impactPillar || 'Social',
      tags: parseTags(req.body.tags) || [],
      ...getBlogMedia(req),
      author: req.user?._id,
      // Authenticated administrators publish directly; saving a draft remains private.
      status: blogStatus === StatusEnum.Draft ? StatusEnum.Draft : StatusEnum.Approved,
      approvedAt: blogStatus === StatusEnum.Draft ? undefined : new Date(),
      isFeatured: false,
      metaDescription,
      excerpt,
    });

    if (newBlog.status === StatusEnum.Approved) void notifyNewBlogIfNeeded(newBlog._id);

    return res.status(201).json({ success: true, data: newBlog });
  } catch (error) {
    return fail(res, error, 'create blog');
  }
});

/** PUT and PATCH differ only in intent here; both apply whatever fields arrive. */
const applyBlogUpdate = async (req: Request, res: Response) => {
  try {
    parseBodyData(req);
    validateRequiredText(req.body, ['title', 'slug', 'category', 'content', 'impactPillar']);

    const blogUpdates = pick(req.body, ['title', 'slug', 'category', 'content', 'impactPillar', 'excerpt', 'metaDescription', 'status', 'isFeatured', 'tags']);
    const existingBlog = await Blog.findById(req.params.id);
    if (!existingBlog) return res.status(404).json({ success: false, message: 'Blog not found' });
    delete blogUpdates.attachments;
    delete blogUpdates.retainedAttachmentKeys;
    Object.assign(blogUpdates, getBlogMedia(req, existingBlog.attachments || []));

    const tags = parseTags(req.body.tags);
    if (tags) blogUpdates.tags = tags;

    if (typeof blogUpdates.content === 'string') {
      blogUpdates.content = sanitizeRichText(blogUpdates.content);
    }

    if (blogUpdates.status === StatusEnum.Approved && (existingBlog.status !== StatusEnum.Approved || !existingBlog.approvedAt)) {
      blogUpdates.approvedAt = new Date();
    }

    const editedBlog = await Blog.findByIdAndUpdate(req.params.id, { $set: blogUpdates }, { new: true, runValidators: true });
    if (!editedBlog) return res.status(404).json({ success: false, message: 'Blog not found' });

    if (editedBlog.status === StatusEnum.Approved) void notifyNewBlogIfNeeded(editedBlog._id);

    return res.json({ editedBlog });
  } catch (error) {
    return fail(res, error, 'update blog');
  }
};

router.put('/blogs/:id', validateObjectId('id'), blogUpload, applyBlogUpdate);
router.patch('/blogs/:id', validateObjectId('id'), blogUpload, applyBlogUpdate);

// DELETE /api/admin/blogs/:id — Soft delete (set status to deleted)
router.delete('/blogs/:id', validateObjectId('id'), async (req: Request, res: Response) => {
  try {
    const updated = await Blog.findByIdAndUpdate(req.params.id, { status: StatusEnum.Deleted }, { new: true });
    if (!updated) return res.status(404).json({ success: false, message: 'Blog not found' });
    return res.json({ success: true, message: 'Blog status updated successfully' });
  } catch (error) {
    return fail(res, error, 'delete blog');
  }
});

// POST /api/admin/blogs/:blogId/comment — Admin post comment
router.post('/blogs/:blogId/comment', validateObjectId('blogId'), async (req: Request, res: Response) => {
  try {
    const { blogId } = req.params;
    const { text } = req.body;

    if (typeof text !== 'string' || !text.trim() || text.length > 5000) {
      return res.status(400).json({ success: false, message: 'Comment must contain between 1 and 5,000 characters.' });
    }

    const blog = await Blog.findById(blogId);
    if (!blog) return res.status(404).json({ success: false, message: 'Blog not found' });

    const newComment = await Comment.create({ blogId, user: req.user?._id, text });
    await Blog.findByIdAndUpdate(blogId, { $inc: { totalComments: 1 } });

    return res.status(201).json({
      success: true,
      data: { comments: [newComment] },
      message: 'Comment added successfully',
    });
  } catch (error) {
    return fail(res, error, 'add comment');
  }
});

export default router;
