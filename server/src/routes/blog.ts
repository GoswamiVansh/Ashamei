import { Router, Request, Response } from 'express';
import Blog, { StatusEnum } from '../models/Blog';
import Comment from '../models/Comment';
import Subscriber from '../models/Subscriber';
import mongoose, { type FilterQuery } from 'mongoose';
import { authMiddleware } from '../middlewares/authMiddleware';
import { escapeRegex } from '../middleware/security';

const router = Router();

/* -------------------------------------------------------------------------- */
/*                          GET /api/blogs — List Blogs                       */
/* -------------------------------------------------------------------------- */
router.get('/', async (req: Request, res: Response) => {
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

    // Public users only see approved blogs
    // Admin requests can pass status param to see all
    if (status) {
      const statuses = (status as string).split(',').filter(Boolean);
      if (statuses.length === 1) {
        query.status = statuses[0];
      } else if (statuses.length > 1) {
        query.status = { $in: statuses };
      }
    } else {
      query.status = StatusEnum.Approved;
    }

    if (category) {
      const cats = (category as string).split(',').filter(Boolean);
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
      const tagList = (tags as string).split(',').filter(Boolean);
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

    const isAdminRequest = (status as string)?.includes('pending') || (status as string)?.includes('rejected');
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
      data: blogs,
      meta: {
        total,
        page: pageNum,
        limit: limitNum,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

/* -------------------------------------------------------------------------- */
/*                  GET /api/blogs/me — List user's own blogs                 */
/* -------------------------------------------------------------------------- */
router.get('/me', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { status, page = '1', limit = '10' } = req.query;
    
    const query: any = { author: req.user?._id };

    if (status) {
      const statuses = (status as string).split(',').filter(Boolean);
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
      data: blogs,
      meta: { total, page: pageNum, limit: limitNum },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

/* -------------------------------------------------------------------------- */
/*                      GET /api/blogs/:slug — Blog Detail                    */
/* -------------------------------------------------------------------------- */
router.get('/:slug', async (req: Request, res: Response) => {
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

    return res.json(blog);
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

/* -------------------------------------------------------------------------- */
/*               GET /api/blogs/:blogId/comments — Fetch Comments             */
/* -------------------------------------------------------------------------- */
router.get('/:blogId/comments', async (req: Request, res: Response) => {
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

    const comments = await Comment.find(query)
      .populate('user', 'fullname picture')
      .sort({ _id: -1 })
      .limit(limit)
      .lean();

    return res.json(comments);
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

/* -------------------------------------------------------------------------- */
/*                  POST /api/blogs/subscribe — Email Subscribe               */
/* -------------------------------------------------------------------------- */
router.post('/subscribe', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      return res.status(400).json({ success: false, message: 'Valid email is required' });
    }

    const existing = await Subscriber.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Email already subscribed' });
    }

    await Subscriber.create({ email: email.toLowerCase() });

    return res.status(201).json({
      success: true,
      message: 'Successfully subscribed to blog updates!',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

/* -------------------------------------------------------------------------- */
/*                  POST /api/blogs — Create blog (User)                      */
/* -------------------------------------------------------------------------- */
import multer from 'multer';
import path from 'path';

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, path.join(__dirname, '../../uploads')),
    filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
  })
});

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

router.post('/', authMiddleware, upload.single('document'), async (req: Request, res: Response) => {
  try {
    parseBodyData(req);

    const { title, category, content, impactPillar, excerpt, metaDescription } = req.body;
    let { tags, slug } = req.body;
    const file = req.file;

    // Parse tags
    if (typeof tags === 'string') {
      try { tags = JSON.parse(tags); } catch { tags = tags.split(',').map((t: string) => t.trim()).filter(Boolean); }
    }

    if (!slug) {
      slug = (title || 'untitled').toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '');
    }

    let featuredImage;
    if (file) {
      featuredImage = { url: `/uploads/${file.filename}`, key: file.filename };
    }

    const existing = await Blog.findOne({ slug });
    if (existing) {
      slug += '-' + Date.now();
    }

    const newBlog = await Blog.create({
      title,
      slug,
      category,
      content,
      impactPillar: impactPillar || 'Social',
      tags: tags || [],
      featuredImage,
      author: req.user?._id, // Set author from token
      status: StatusEnum.Pending, // Users always submit as pending
      isFeatured: false,
      metaDescription,
      excerpt,
    });
    
    return res.status(201).json({ success: true, data: newBlog });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

/* -------------------------------------------------------------------------- */
/*                  POST /api/blogs/:blogId/comment — Add Comment             */
/* -------------------------------------------------------------------------- */
router.post('/:blogId/comment', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { blogId } = req.params;
    const { text } = req.body;

    if (!text) {
      return res.status(400).json({ success: false, message: 'Comment text is required' });
    }

    if (!mongoose.Types.ObjectId.isValid(blogId)) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }

    const blog = await Blog.findById(blogId);
    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }

    const newComment = await Comment.create({
      blogId,
      user: req.user?._id,
      text,
    });

    blog.totalComments += 1;
    await blog.save();

    const populatedComment = await newComment.populate('user', 'fullname picture');

    return res.status(201).json({ success: true, data: populatedComment });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

/* -------------------------------------------------------------------------- */
/*                  POST /api/blogs/:blogId/like — Toggle Like                */
/* -------------------------------------------------------------------------- */
router.post('/:blogId/like', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { blogId } = req.params;
    const userId = req.user?._id;

    if (!mongoose.Types.ObjectId.isValid(blogId)) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }

    const blog = await Blog.findById(blogId);
    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }

    const likeIndex = blog.likes.indexOf(userId as any);

    if (likeIndex === -1) {
      blog.likes.push(userId as any);
      blog.totalLikes += 1;
    } else {
      blog.likes.splice(likeIndex, 1);
      blog.totalLikes -= 1;
    }

    await blog.save();
    return res.status(200).json({ success: true, isLiked: likeIndex === -1, totalLikes: blog.totalLikes });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

/* -------------------------------------------------------------------------- */
/*                  PUT /api/blogs/:blogId — Edit Blog (User)                 */
/* -------------------------------------------------------------------------- */
router.put('/:blogId', authMiddleware, upload.single('document'), async (req: Request, res: Response) => {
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
    const file = req.file;

    if (typeof tags === 'string') {
      try { tags = JSON.parse(tags); } catch { tags = tags.split(',').map((t: string) => t.trim()).filter(Boolean); }
    }

    if (title) blog.title = title;
    if (category) blog.category = category;
    if (content) blog.content = content;
    if (impactPillar) blog.impactPillar = impactPillar;
    if (excerpt !== undefined) blog.excerpt = excerpt;
    if (metaDescription !== undefined) blog.metaDescription = metaDescription;
    if (tags) blog.tags = tags;
    
    // User can save as draft or submit for review (Pending). They can't set it to Approved.
    if (status === StatusEnum.Draft || status === StatusEnum.Pending) {
      blog.status = status;
    } else {
      blog.status = StatusEnum.Pending; // default back to pending if they edit it
    }

    if (file) {
      blog.featuredImage = { url: `/uploads/${file.filename}`, key: file.filename };
    }

    await blog.save();

    return res.status(200).json({ success: true, data: blog });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

/* -------------------------------------------------------------------------- */
/*                  DELETE /api/blogs/:blogId — Delete Blog (User)            */
/* -------------------------------------------------------------------------- */
router.delete('/:blogId', authMiddleware, async (req: Request, res: Response) => {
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
    return res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
