import { Router, Request, Response, NextFunction } from 'express';
import Blog, { StatusEnum } from '../models/Blog';
import Comment from '../models/Comment';
import Newsletter from '../models/Newsletter';
import mongoose, { type FilterQuery } from 'mongoose';
import { authMiddleware } from '../middlewares/authMiddleware';
import { escapeRegex, writeLimiter } from '../middleware/security';
import { isValidEmail } from '../middleware/validation';
import { sanitizeRichText, sanitizeBlogForRead } from '../utils/sanitizeHtml';
import { blogUpload, getBlogMedia, BlogMediaError } from '../middleware/blogUpload';
import { sendWelcomeEmail } from '../utils/mailer';
import { notifyNewBlogIfNeeded } from '../utils/notifications';

import { downloadBlogAttachment } from './blogAttachment';

const router = Router();

router.get('/:blogId/attachments/:key', downloadBlogAttachment());

/* -------------------------------------------------------------------------- */
/*                          GET /api/blogs — List Blogs                       */
/* -------------------------------------------------------------------------- */
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      tags,
      search,
      category,
      featured,
      impactPillar,
      status,
      sort,
      page = '1',
      limit = '10',
    } = req.query;

    const query: FilterQuery<any> = {};

    // Public filters must never select unpublished content.
    query.status = StatusEnum.Approved;

    if (category) {
      const cats = String(category).split(',').filter(Boolean);
      if (cats.length > 0) {
        query.category = { $in: cats };
      }
    }

    if (impactPillar) {
      query.impactPillar = impactPillar as string;
    }

    if (featured) {
      query.isFeatured = String(featured) === 'true';
    }

    if (tags) {
      const tagList = String(tags).split(',').filter(Boolean);
      if (tagList.length > 0) {
        query.tags = { $in: tagList };
      }
    }

    if (search) {
      const escaped = escapeRegex(search as string);
      const searchRegex = new RegExp(escaped, 'i');
      query.$or = [
        { title: { $regex: searchRegex } },
        { tags: { $in: [searchRegex] } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.max(1, Math.min(50, parseInt(limit as string, 10) || 10));

    const isAdminRequest = String(status)?.includes('pending') || String(status)?.includes('rejected');
    let sortCriteria: Record<string, 1 | -1> = isAdminRequest
      ? { createdAt: -1 }
      : { approvedAt: -1, createdAt: -1 };

    // Trending = most engaged-with first, recency as the tie-breaker.
    if (sort === 'trending') {
      sortCriteria = { totalLikes: -1, totalComments: -1, createdAt: -1 };
    }

    const [blogs, total] = await Promise.all([
      Blog.find(query)
        .populate('author', 'fullname picture')
        .sort(sortCriteria)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Blog.countDocuments(query),
    ]);

    return res.json({
      data: blogs.map(sanitizeBlogForRead),
      meta: {
        total,
        page: pageNum,
        limit: limitNum,
      },
    });
  } catch (error: any) {
    if (error instanceof BlogMediaError) return res.status(400).json({ success: false, message: error.message });
    return next(error);
  }
});

/* -------------------------------------------------------------------------- */
/*                  GET /api/blogs/me — List user's own blogs                 */
/* -------------------------------------------------------------------------- */
router.get('/me', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status, page = '1', limit = '10' } = req.query;
    
    const query: any = { author: req.user?._id };

    if (status) {
      const statuses = String(status).split(',').filter(Boolean);
      query.status = statuses.length === 1 ? statuses[0] : { $in: statuses };
    } else {
      query.status = { $in: [StatusEnum.Approved, StatusEnum.Pending, StatusEnum.Draft, StatusEnum.Rejected] };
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

    return res.json({
      data: blogs.map(sanitizeBlogForRead),
      meta: { total, page: pageNum, limit: limitNum },
    });
  } catch (error: any) {
    if (error instanceof BlogMediaError) return res.status(400).json({ success: false, message: error.message });
    return next(error);
  }
});

/* -------------------------------------------------------------------------- */
/*                      GET /api/blogs/:slug — Blog Detail                    */
/* -------------------------------------------------------------------------- */
router.get('/:slug', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { slug } = req.params;

    let query: FilterQuery<any> = { slug };
    if (mongoose.Types.ObjectId.isValid(slug)) {
      query = { _id: slug };
    }

    // Public: only approved blogs
    query.status = { $in: [StatusEnum.Approved] };

    const blog = await Blog.findOne(query).populate('author', 'fullname picture').lean();

    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }

    return res.json(sanitizeBlogForRead(blog));
  } catch (error: any) {
    if (error instanceof BlogMediaError) return res.status(400).json({ success: false, message: error.message });
    return next(error);
  }
});

/* -------------------------------------------------------------------------- */
/*               GET /api/blogs/:blogId/comments — Fetch Comments             */
/* -------------------------------------------------------------------------- */
router.get('/:blogId/comments', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { blogId } = req.params;
    const { cursor } = req.query;
    const limit = 10;

    const query: any = {};

    if (mongoose.Types.ObjectId.isValid(blogId)) {
      query.blogId = new mongoose.Types.ObjectId(blogId);
    } else {
      return res.json([]);
    }

    if (cursor && mongoose.Types.ObjectId.isValid(cursor as string)) {
      query._id = { $lt: new mongoose.Types.ObjectId(cursor as string) };
    }

    if (!await Blog.exists({ _id: blogId, status: StatusEnum.Approved })) return res.status(404).json({ success: false, message: "Blog not found" });
    const comments = await Comment.find(query)
      .populate('user', 'fullname picture')
      .sort({ _id: -1 })
      .limit(limit)
      .lean();

    return res.json(comments);
  } catch (error: any) {
    if (error instanceof BlogMediaError) return res.status(400).json({ success: false, message: error.message });
    return next(error);
  }
});

/* -------------------------------------------------------------------------- */
/*                  POST /api/blogs/subscribe — Email Subscribe               */
/* -------------------------------------------------------------------------- */
router.post('/subscribe', writeLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email } = req.body;

    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Valid email is required' });
    }

    const normalized = email.trim().toLowerCase();

    const existing = await Newsletter.findOne({ email: normalized });
    if (existing) {
      if (existing.active) {
        return res.status(200).json({ success: true, message: 'You are already subscribed to updates!' });
      }
      existing.active = true;
      existing.unsubscribedAt = undefined;
      await existing.save();
      void sendWelcomeEmail(existing.email, existing.unsubscribeToken);
      return res.status(200).json({ success: true, message: 'Welcome back! You have been re-subscribed.' });
    }

    const subscriber = await Newsletter.create({ email: normalized, source: 'blog' });
    void sendWelcomeEmail(subscriber.email, subscriber.unsubscribeToken);

    return res.status(201).json({
      success: true,
      message: 'Successfully subscribed to blog updates!',
    });
  } catch (error) {
    console.error('Blog subscribe error:', error);
    return res.status(500).json({ success: false, message: 'Failed to subscribe' });
  }
});

/* -------------------------------------------------------------------------- */
/*                  POST /api/blogs — Create blog (User)                      */
/* -------------------------------------------------------------------------- */
// Uses the shared uploader: size-capped, MIME-allowlisted, and it rewrites the
// attacker-controlled originalname. A bare multer() here would let any
// authenticated user write an arbitrarily named, arbitrarily large file.

const parseBodyData = (req: Request) => {
  if (req.body.data) {
    try {
      const parsedData = JSON.parse(req.body.data);
      req.body = { ...req.body, ...parsedData };
    } catch (e) {
      // ignore parse error
    }
  }
};

router.post('/', authMiddleware, blogUpload, async (req: Request, res: Response, next: NextFunction) => {
  try {
    parseBodyData(req);

    const { title, category, content, impactPillar, excerpt, metaDescription } = req.body;
    let { tags, slug } = req.body;
    const media = getBlogMedia(req);

    // Parse tags
    if (typeof tags === 'string') {
      try { tags = JSON.parse(tags); } catch { tags = tags.split(',').map((t: string) => t.trim()).filter(Boolean); }
    }

    if (!slug) {
      slug = (title || 'untitled').toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '');
    }


    const existing = await Blog.findOne({ slug });
    if (existing) {
      slug += '-' + Date.now();
    }

    const publishingDirectly = req.user?.role === 'admin' && req.body.status !== StatusEnum.Draft;
    const newBlog = await Blog.create({
      title,
      slug,
      category,
      // Rendered on the public page with dangerouslySetInnerHTML — strip
      // scripts and event handlers before anything reaches the database.
      content: sanitizeRichText(content),
      impactPillar: impactPillar || 'Social',
      tags: tags || [],
      ...media,
      author: req.user?._id, // Set author from token
      status: req.body.status === StatusEnum.Draft ? StatusEnum.Draft : publishingDirectly ? StatusEnum.Approved : StatusEnum.Pending,
      approvedAt: publishingDirectly ? new Date() : undefined,
      isFeatured: false,
      metaDescription,
      excerpt,
    });
    
    if (newBlog.status === StatusEnum.Approved) void notifyNewBlogIfNeeded(newBlog._id);

    return res.status(201).json({ success: true, data: newBlog });
  } catch (error: any) {
    if (error instanceof BlogMediaError) return res.status(400).json({ success: false, message: error.message });
    return next(error);
  }
});

/* -------------------------------------------------------------------------- */
/*                  POST /api/blogs/:blogId/comment — Add Comment             */
/* -------------------------------------------------------------------------- */
router.post('/:blogId/comment', authMiddleware, writeLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { blogId } = req.params;
    const { text } = req.body;

    if (typeof text !== "string" || !text.trim() || text.length > 5000) {
      return res.status(400).json({ success: false, message: 'Comment text is required' });
    }

    if (!mongoose.Types.ObjectId.isValid(blogId)) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }

    const blog = await Blog.findOne({ _id: blogId, status: StatusEnum.Approved });
    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }

    const newComment = await Comment.create({
      blogId,
      user: req.user?._id,
      text,
    });

    await Blog.updateOne({ _id: blogId }, { $inc: { totalComments: 1 } });

    const populatedComment = await newComment.populate('user', 'fullname picture');

    return res.status(201).json({ success: true, data: populatedComment });
  } catch (error: any) {
    if (error instanceof BlogMediaError) return res.status(400).json({ success: false, message: error.message });
    return next(error);
  }
});

/* -------------------------------------------------------------------------- */
/*                  POST /api/blogs/:blogId/like — Toggle Like                */
/* -------------------------------------------------------------------------- */
router.post('/:blogId/like', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { blogId } = req.params;
    const userId = req.user?._id;

    if (!mongoose.Types.ObjectId.isValid(blogId)) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }

    const blog = await Blog.findOne({ _id: blogId, status: StatusEnum.Approved });
    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }

    const id = new mongoose.Types.ObjectId(userId);
    const updated = await Blog.findOneAndUpdate({ _id: blogId, status: StatusEnum.Approved }, [
      { $set: { likes: { $cond: [{ $in: [id, { $ifNull: ['$likes', []] }] }, { $setDifference: ['$likes', [id]] }, { $concatArrays: [{ $ifNull: ['$likes', []] }, [id]] }] } } },
      { $set: { totalLikes: { $size: '$likes' } } },
    ], { new: true });
    if (!updated) return res.status(404).json({ success: false, message: 'Blog not found' });
    return res.json({ success: true, isLiked: updated.likes.some((like: unknown) => String(like) === userId), totalLikes: updated.totalLikes });
  } catch (error: any) {
    if (error instanceof BlogMediaError) return res.status(400).json({ success: false, message: error.message });
    return next(error);
  }
});

/* -------------------------------------------------------------------------- */
/*                  PUT /api/blogs/:blogId — Edit Blog (User)                 */
/* -------------------------------------------------------------------------- */
router.put('/:blogId', authMiddleware, blogUpload, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { blogId } = req.params;
    const userId = req.user?._id;

    if (!mongoose.Types.ObjectId.isValid(blogId)) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }

    const blog = await Blog.findOne({ _id: blogId, author: userId });
    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog not found or unauthorized' });
    }

    parseBodyData(req);
    const { title, category, content, impactPillar, excerpt, metaDescription } = req.body;
    let { tags, status } = req.body;
    const media = getBlogMedia(req, blog.attachments || []);

    if (typeof tags === 'string') {
      try { tags = JSON.parse(tags); } catch { tags = tags.split(',').map((t: string) => t.trim()).filter(Boolean); }
    }

    if (title) blog.title = title;
    if (category) blog.category = category;
    if (content) blog.content = sanitizeRichText(content);
    if (impactPillar) blog.impactPillar = impactPillar;
    if (excerpt !== undefined) blog.excerpt = excerpt;
    if (metaDescription !== undefined) blog.metaDescription = metaDescription;
    if (tags) blog.tags = tags;
    
    // Role comes from the authenticated account, never the submitted payload.
    // Admin edits stay published; an omitted status never publishes a saved draft.
    if (req.user?.role === 'admin') {
      const nextStatus = status === StatusEnum.Draft || (status === undefined && blog.status === StatusEnum.Draft)
        ? StatusEnum.Draft : StatusEnum.Approved;
      if (nextStatus === StatusEnum.Approved && (blog.status !== StatusEnum.Approved || !blog.approvedAt)) blog.approvedAt = new Date();
      blog.status = nextStatus;
    } else if (status === StatusEnum.Draft || status === StatusEnum.Pending) {
      blog.status = status;
    } else {
      blog.status = StatusEnum.Pending; // default back to pending if they edit it
    }

    blog.attachments = media.attachments;
    if (media.featuredImage !== undefined) blog.featuredImage = media.featuredImage;

    await blog.save();

    if (blog.status === StatusEnum.Approved) void notifyNewBlogIfNeeded(blog._id);

    return res.status(200).json({ success: true, data: blog });
  } catch (error: any) {
    if (error instanceof BlogMediaError) return res.status(400).json({ success: false, message: error.message });
    return next(error);
  }
});

/* -------------------------------------------------------------------------- */
/*                  DELETE /api/blogs/:blogId — Delete Blog (User)            */
/* -------------------------------------------------------------------------- */
router.delete('/:blogId', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { blogId } = req.params;
    const userId = req.user?._id;

    if (!mongoose.Types.ObjectId.isValid(blogId)) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }

    const blog = await Blog.findOne({ _id: blogId, author: userId });
    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog not found or unauthorized' });
    }

    await Blog.findByIdAndDelete(blogId);

    return res.status(200).json({ success: true, message: 'Blog deleted successfully' });
  } catch (error: any) {
    if (error instanceof BlogMediaError) return res.status(400).json({ success: false, message: error.message });
    return next(error);
  }
});

export default router;
