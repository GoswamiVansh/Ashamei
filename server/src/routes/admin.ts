import { Router, Request, Response } from 'express';
import Reel from '../models/Reel';
import Resource from '../models/Resource';
import Review from '../models/Review';
import Blog, { StatusEnum } from '../models/Blog';
import Comment from '../models/Comment';
import mongoose from 'mongoose';
import { adminAuthMiddleware } from '../middlewares/authMiddleware';
import upload from '../config/upload';
import { escapeRegex } from '../middleware/security';

const router = Router();

// In-Memory Fallback State (if MongoDB is disconnected/in development without local DB)
let inMemoryReels = [
  {
    _id: 'reel-1',
    title: 'Last-Mile Mobile Diagnostic Clinic in Tribal Rajasthan',
    category: 'Healthcare',
    location: 'Udaipur District, Rajasthan',
    thumbnailUrl: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=600&q=80',
    videoUrl: '',
    views: '48.2K views',
    createdAt: new Date().toISOString()
  },
  {
    _id: 'reel-2',
    title: 'First-Generation Girls Learning Coding in Rural Bihar',
    category: 'Education',
    location: 'Gaya District, Bihar',
    thumbnailUrl: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=600&q=80',
    videoUrl: '',
    views: '62.4K views',
    createdAt: new Date().toISOString()
  },
  {
    _id: 'reel-3',
    title: 'Women SHG Federation Disbursing Revolving Micro-Loans',
    category: 'Livelihoods',
    location: 'Koraput District, Odisha',
    thumbnailUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=600&q=80',
    videoUrl: '',
    views: '35.9K views',
    createdAt: new Date().toISOString()
  },
  {
    _id: 'reel-4',
    title: 'Statutory CSR Field Audit & Community Ownership',
    category: 'CSR & Impact',
    location: 'Field HQ & 5 States',
    thumbnailUrl: 'https://images.unsplash.com/photo-1531545514256-b1400bc00f31?auto=format&fit=crop&w=800&q=80',
    videoUrl: '',
    views: '19.1K views',
    createdAt: new Date().toISOString()
  },
  {
    _id: 'reel-5',
    title: 'Solar Drinking Water Filtration Unit Maintenance by Youth',
    category: 'Rural Infrastructure',
    location: 'Bastar District, Chhattisgarh',
    thumbnailUrl: 'https://images.unsplash.com/photo-1541971875076-8f970d573be6?auto=format&fit=crop&w=600&q=80',
    videoUrl: '',
    views: '28.7K views',
    createdAt: new Date().toISOString()
  }
];

let inMemoryResources = [
  {
    _id: 'res-1',
    title: 'Ashamei Foundation Expands Rural Health Coverage to 12 New Districts in UP & MP',
    resourceType: 'media',
    dateOrYear: 'June 2025',
    summaryOrDescription: 'The Foundation inaugurated 12 new mobile diagnostic vans equipped with point-of-care testing facilities.',
    categoryOrTier: 'Healthcare',
    outletOrSource: 'Press Trust of India',
    externalUrl: 'https://pti.in',
    createdAt: new Date().toISOString()
  },
  {
    _id: 'res-2',
    title: 'National Grassroots Social Impact Excellence Award',
    resourceType: 'award',
    dateOrYear: '2025',
    summaryOrDescription: 'Conferred for demonstrable and audited social returns across rural healthcare screening and diagnostic centers.',
    categoryOrTier: 'National Recognition',
    outletOrSource: 'Ministry of Social Justice & Empowerment',
    createdAt: new Date().toISOString()
  },
  {
    _id: 'res-3',
    title: 'FY 2024-25 Audited Financial Statements & CSR Allocation Report',
    resourceType: 'financial',
    dateOrYear: '2024-25',
    summaryOrDescription: 'Complete audited statement showing 89.2% direct project expenditure across healthcare and education.',
    categoryOrTier: 'Statutory Audit',
    outletOrSource: 'BSR & Co. Chartered Accountants',
    createdAt: new Date().toISOString()
  },
  {
    _id: 'res-4',
    title: 'Statutory Data Protection & Beneficiary Privacy Policy',
    resourceType: 'policy',
    dateOrYear: '2025',
    summaryOrDescription: 'Defines strict standards for protecting patient health records, biometric screening data, and financial records.',
    categoryOrTier: 'Statutory Compliance',
    outletOrSource: 'Ashamei Governance Board',
    createdAt: new Date().toISOString()
  }
];

let inMemoryReviews = [
  {
    _id: 'rev-1',
    name: 'Dr. Rajesh Bhardwaj',
    role: 'Head of Rural Health Partnerships',
    organization: 'National Medical Mission',
    location: 'New Delhi',
    comment: 'Ashamei Foundation operates with exceptional statutory rigor and transparency. Their diagnostic mobile clinics reached tribal blocks where no primary health infrastructure previously existed.',
    rating: 5,
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    createdAt: new Date().toISOString()
  },
  {
    _id: 'rev-2',
    name: 'Sunita Devi',
    role: 'Sarpanch & SHG President',
    organization: 'Gram Panchayat Udaipur',
    location: 'Rajasthan',
    comment: 'Our village committee manages the micro-grant fund completely independently today. The foundation never acts as a middleman; they empowered us to lead.',
    rating: 5,
    avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
    createdAt: new Date().toISOString()
  },
  {
    _id: 'rev-3',
    name: 'Vikramaditya Mehta',
    role: 'Director of CSR & Sustainability',
    organization: 'Apex Industrial Group',
    location: 'Mumbai',
    comment: 'For institutional donors requiring 100% compliance under Section 135 and 80G, Ashamei provides clean audited tracking down to every single rupee disbursed.',
    rating: 5,
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    createdAt: new Date().toISOString()
  }
];

let inMemoryBlogs = [
  {
    _id: 'blog-1',
    slug: 'last-mile-healthcare-delivery-rural-india',
    title: 'Solving Last-Mile Healthcare Delivery in Underserved Blocks of Rural India',
    author: 'Dr. Anaya Rao, Field Medical Director',
    date: 'June 28, 2025',
    category: 'Healthcare',
    readTime: '6 min read',
    image: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&q=80',
    excerpt: 'How our mobile diagnostic vans and community health workers bridge the gap between primary health centers and remote villages, screening over 80,000 residents annually.',
    tags: ['Primary Healthcare', 'Rural Diagnostics', 'Field Medicine'],
    createdAt: new Date().toISOString()
  },
  {
    _id: 'blog-2',
    slug: 'empowering-women-shgs-revolving-micro-grants',
    title: 'Empowering Women Self-Help Groups Through Revolving Micro-Grants & Financial Literacy',
    author: 'Meera Sharma, Livelihood Program Lead',
    date: 'May 15, 2025',
    category: 'Livelihoods',
    readTime: '8 min read',
    image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80',
    excerpt: 'A deep dive into our object-linked financial assistance framework that has helped 1,200+ rural women transition from daily wage labor to self-sustained artisan collectives.',
    tags: ['Microfinance', 'Women Empowerment', 'Rural Enterprise'],
    createdAt: new Date().toISOString()
  },
  {
    _id: 'blog-3',
    slug: 'remedial-education-first-generation-learners',
    title: 'Digital Community Learning Hubs: A Lifeline for First-Generation School Learners',
    author: 'Rajat Verma, Head of Educational Initiatives',
    date: 'April 10, 2025',
    category: 'Education',
    readTime: '5 min read',
    image: 'https://images.unsplash.com/photo-1610500796385-3ffc1ae2f046?w=800&q=80',
    excerpt: 'Why local community mentors and digital access points reduce school dropout rates by 68% across tribal belts in Jharkhand and Odisha without requiring student relocation.',
    tags: ['Remedial Tutoring', 'Digital Literacy', 'Tribal Education'],
    createdAt: new Date().toISOString()
  },
  {
    _id: 'blog-4',
    slug: 'section-135-csr-compliance-governance-best-practices',
    title: 'Section 135 CSR Compliance: Maximizing Social Return on Investment (SROI)',
    author: 'Vikramaditya Ghosh, Chief Governance Officer',
    date: 'March 22, 2025',
    category: 'CSR & Governance',
    readTime: '7 min read',
    image: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&q=80',
    excerpt: 'Best practices for corporate partners to structure Schedule VII projects with transparent utilization certificates, independent third-party audits, and measurable social benchmarks.',
    tags: ['CSR Compliance', 'Schedule VII', 'Impact Auditing'],
    createdAt: new Date().toISOString()
  },
  {
    _id: 'blog-5',
    slug: 'building-climate-resilient-village-infrastructure',
    title: 'Building Climate-Resilient Village Infrastructure: Our Clean Water & Sanitation Pilots',
    author: 'Arun K. Patel, Field Operations Coordinator',
    date: 'February 14, 2025',
    category: 'Sustainability',
    readTime: '6 min read',
    image: 'https://images.unsplash.com/photo-1559757175-5700dde675bc?w=800&q=80',
    excerpt: 'Examining the community ownership model behind solar-powered village water filtration kiosks and decentralized waste management systems across arid districts.',
    tags: ['Clean Water', 'Sanitation', 'Solar Infrastructure'],
    createdAt: new Date().toISOString()
  },
  {
    _id: 'blog-6',
    slug: 'volunteer-stories-three-months-on-ground-jharkhand',
    title: 'From Classroom to Field: Lessons from a 3-Month Summer Fellowship in Jharkhand',
    author: 'Priya Nair, Former Field Fellow',
    date: 'January 18, 2025',
    category: 'Field Stories',
    readTime: '4 min read',
    image: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&q=80',
    excerpt: 'A first-person account of living and volunteering at a rural diagnostic van unit, capturing the resilience and aspirations of rural Indian families.',
    tags: ['Fellowship', 'Volunteering', 'On-Ground Experience'],
    createdAt: new Date().toISOString()
  }
];

const isDbConnected = () => mongoose.connection.readyState === 1;

/** The public GET /api/reels serves this same list when MongoDB is down, so admin edits show up there too. */
export const getFallbackReels = () => inMemoryReels;

/* ========================================================================== */
/*                                REELS CRUD                                  */
/* ========================================================================== */
router.get('/reels', adminAuthMiddleware, async (_req: Request, res: Response) => {
  try {
    if (isDbConnected()) {
      const reels = await Reel.find().sort({ createdAt: -1 });
      return res.json({ success: true, data: reels });
    }
    return res.json({ success: true, data: inMemoryReels });
  } catch (error) {
    return res.json({ success: true, data: inMemoryReels });
  }
});

router.post('/reels', adminAuthMiddleware, upload.fields([{ name: 'videoFile', maxCount: 1 }, { name: 'thumbnailFile', maxCount: 1 }]), async (req: Request, res: Response) => {
  try {
    const { title, category, location, views, videoLink } = req.body;
    let { thumbnailUrl, videoUrl } = req.body;
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };

    if (files && files['thumbnailFile']) {
      thumbnailUrl = `/uploads/${files['thumbnailFile'][0].filename}`;
    }
    
    if (files && files['videoFile']) {
      videoUrl = `/uploads/${files['videoFile'][0].filename}`;
    }

    let externalLink = videoLink || '';

    if (isDbConnected()) {
      const newReel = await Reel.create({ title, category, location, thumbnailUrl, videoUrl, externalLink, views });
      inMemoryReels.unshift(newReel as any);
      return res.status(201).json({ success: true, data: newReel });
    }
    const newReel = {
      _id: 'reel-' + Date.now(),
      title,
      category: category || 'Healthcare',
      location: location || 'India',
      thumbnailUrl: thumbnailUrl || 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=600&q=80',
      videoUrl: videoUrl || '',
      externalLink: externalLink || '',
      views: views || '10K views',
      createdAt: new Date().toISOString()
    };
    inMemoryReels.unshift(newReel);
    return res.status(201).json({ success: true, data: newReel });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/reels/:id', adminAuthMiddleware, upload.fields([{ name: 'videoFile', maxCount: 1 }, { name: 'thumbnailFile', maxCount: 1 }]), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    let updateData = { ...req.body };
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };

    if (files && files['thumbnailFile']) {
      updateData.thumbnailUrl = `/uploads/${files['thumbnailFile'][0].filename}`;
    }
    if (files && files['videoFile']) {
      updateData.videoUrl = `/uploads/${files['videoFile'][0].filename}`;
    }
    if (req.body.videoLink !== undefined) {
      updateData.externalLink = req.body.videoLink;
    }

    if (isDbConnected() && mongoose.Types.ObjectId.isValid(id)) {
      const updated = await Reel.findByIdAndUpdate(id, updateData, { new: true });
      if (updated) return res.json({ success: true, data: updated });
    }
    const idx = inMemoryReels.findIndex(r => r._id === id);
    if (idx !== -1) {
      inMemoryReels[idx] = { ...inMemoryReels[idx], ...updateData };
      return res.json({ success: true, data: inMemoryReels[idx] });
    }
    return res.status(404).json({ success: false, message: 'Reel not found' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/reels/:id', adminAuthMiddleware, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (isDbConnected() && mongoose.Types.ObjectId.isValid(id)) {
      await Reel.findByIdAndDelete(id);
    }
    inMemoryReels = inMemoryReels.filter(r => r._id !== id);
    return res.json({ success: true, message: 'Reel deleted successfully' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

/* ========================================================================== */
/*                              RESOURCES CRUD                                */
/* ========================================================================== */
router.get('/resources', adminAuthMiddleware, async (_req: Request, res: Response) => {
  try {
    if (isDbConnected()) {
      const resources = await Resource.find().sort({ createdAt: -1 });
      return res.json({ success: true, data: resources });
    }
    return res.json({ success: true, data: inMemoryResources });
  } catch (error) {
    return res.json({ success: true, data: inMemoryResources });
  }
});

router.post('/resources', adminAuthMiddleware, async (req: Request, res: Response) => {
  try {
    const { title, resourceType, dateOrYear, summaryOrDescription, categoryOrTier, outletOrSource, externalUrl, fileUrl } = req.body;
    if (isDbConnected()) {
      const newRes = await Resource.create({ title, resourceType, dateOrYear, summaryOrDescription, categoryOrTier, outletOrSource, externalUrl, fileUrl });
      inMemoryResources.unshift(newRes as any);
      return res.status(201).json({ success: true, data: newRes });
    }
    const newRes = {
      _id: 'res-' + Date.now(),
      title,
      resourceType: resourceType || 'media',
      dateOrYear: dateOrYear || '2025',
      summaryOrDescription: summaryOrDescription || '',
      categoryOrTier: categoryOrTier || 'General',
      outletOrSource: outletOrSource || 'Ashamei Foundation',
      externalUrl: externalUrl || '',
      fileUrl: fileUrl || '',
      createdAt: new Date().toISOString()
    };
    inMemoryResources.unshift(newRes);
    return res.status(201).json({ success: true, data: newRes });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/resources/:id', adminAuthMiddleware, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (isDbConnected() && mongoose.Types.ObjectId.isValid(id)) {
      const updated = await Resource.findByIdAndUpdate(id, req.body, { new: true });
      if (updated) return res.json({ success: true, data: updated });
    }
    const idx = inMemoryResources.findIndex(r => r._id === id);
    if (idx !== -1) {
      inMemoryResources[idx] = { ...inMemoryResources[idx], ...req.body };
      return res.json({ success: true, data: inMemoryResources[idx] });
    }
    return res.status(404).json({ success: false, message: 'Resource not found' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/resources/:id', adminAuthMiddleware, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (isDbConnected() && mongoose.Types.ObjectId.isValid(id)) {
      await Resource.findByIdAndDelete(id);
    }
    inMemoryResources = inMemoryResources.filter(r => r._id !== id);
    return res.json({ success: true, message: 'Resource deleted successfully' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

/* ========================================================================== */
/*                                REVIEWS CRUD                                */
/* ========================================================================== */
router.get('/reviews', adminAuthMiddleware, async (_req: Request, res: Response) => {
  try {
    if (isDbConnected()) {
      const reviews = await Review.find().sort({ createdAt: -1 });
      return res.json({ success: true, data: reviews });
    }
    return res.json({ success: true, data: inMemoryReviews });
  } catch (error) {
    return res.json({ success: true, data: inMemoryReviews });
  }
});

router.post('/reviews', adminAuthMiddleware, async (req: Request, res: Response) => {
  try {
    const { name, role, organization, location, comment, rating, avatarUrl } = req.body;
    if (isDbConnected()) {
      const newRev = await Review.create({ name, role, organization, location, comment, rating, avatarUrl });
      inMemoryReviews.unshift(newRev as any);
      return res.status(201).json({ success: true, data: newRev });
    }
    const newRev = {
      _id: 'rev-' + Date.now(),
      name,
      role: role || 'Community Partner',
      organization: organization || 'Village Panchayat',
      location: location || 'India',
      comment,
      rating: Number(rating) || 5,
      avatarUrl: avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
      createdAt: new Date().toISOString()
    };
    inMemoryReviews.unshift(newRev);
    return res.status(201).json({ success: true, data: newRev });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/reviews/:id', adminAuthMiddleware, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (isDbConnected() && mongoose.Types.ObjectId.isValid(id)) {
      const updated = await Review.findByIdAndUpdate(id, req.body, { new: true });
      if (updated) return res.json({ success: true, data: updated });
    }
    const idx = inMemoryReviews.findIndex(r => r._id === id);
    if (idx !== -1) {
      inMemoryReviews[idx] = { ...inMemoryReviews[idx], ...req.body };
      return res.json({ success: true, data: inMemoryReviews[idx] });
    }
    return res.status(404).json({ success: false, message: 'Review not found' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/reviews/:id', adminAuthMiddleware, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (isDbConnected() && mongoose.Types.ObjectId.isValid(id)) {
      await Review.findByIdAndDelete(id);
    }
    inMemoryReviews = inMemoryReviews.filter(r => r._id !== id);
    return res.json({ success: true, message: 'Review deleted successfully' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

/* ========================================================================== */
/*                                 BLOGS CRUD                                 */
/* ========================================================================== */

// Helper: parse FormData 'data' JSON field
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

// GET /api/admin/blogs — List all blogs (all statuses) with pagination/search
router.get('/blogs', adminAuthMiddleware, async (req: Request, res: Response) => {
  try {
    const {
      search,
      category,
      status,
      featured,
      impactPillar,
      tags,
      page = '1',
      limit = '10',
    } = req.query;

    const query: any = {};

    // Admin sees all statuses except deleted by default
    if (status) {
      const statuses = (status as string).split(',').filter(Boolean);
      query.status = statuses.length === 1 ? statuses[0] : { $in: statuses };
    } else {
      query.status = { $in: [StatusEnum.Approved, StatusEnum.Pending, StatusEnum.Rejected] };
    }

    if (category) {
      const cats = (category as string).split(',').filter(Boolean);
      if (cats.length > 0) query.category = { $in: cats };
    }

    if (impactPillar) {
      query.impactPillar = impactPillar as string;
    }

    if (featured) {
      query.isFeatured = String(featured) === 'true';
    }

    if (tags) {
      const tagList = (tags as string).split(',').filter(Boolean);
      if (tagList.length > 0) query.tags = { $in: tagList };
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

    if (isDbConnected()) {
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
    }

    // In-memory fallback
    let filtered = [...inMemoryBlogs];
    if (search) {
      const s = (search as string).toLowerCase();
      filtered = filtered.filter(b => b.title.toLowerCase().includes(s));
    }
    const total = filtered.length;
    const start = (pageNum - 1) * limitNum;
    const paged = filtered.slice(start, start + limitNum);

    return res.json({
      data: paged,
      meta: { total, page: pageNum, limit: limitNum },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/admin/blogs — Create blog with FormData (JSON 'data' + file upload)
router.post('/blogs', adminAuthMiddleware, upload.single('document'), async (req: Request, res: Response) => {
  try {
    parseBodyData(req);

    const { title, category, content, impactPillar, excerpt, metaDescription } = req.body;
    let { tags, slug, status: blogStatus } = req.body;
    const file = req.file;

    // Parse tags
    if (typeof tags === 'string') {
      try { tags = JSON.parse(tags); } catch { tags = tags.split(',').map((t: string) => t.trim()).filter(Boolean); }
    }

    // Generate slug
    if (!slug) {
      slug = (title || 'untitled').toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '');
    }

    let featuredImage;
    if (file) {
      featuredImage = { url: `/uploads/${file.filename}`, key: file.filename };
    }

    const isDraft = blogStatus === StatusEnum.Draft;

    if (isDbConnected()) {
      // Check slug uniqueness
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
        author: req.body.author || 'Ashamei Foundation',
        status: isDraft ? StatusEnum.Draft : StatusEnum.Pending,
        isFeatured: false,
        metaDescription,
        excerpt,
      });
      return res.status(201).json({ success: true, data: newBlog });
    }

    // In-memory fallback
    const newBlog = {
      _id: 'blog-' + Date.now(),
      title,
      slug,
      category: category || 'Healthcare',
      content: content || '',
      impactPillar: impactPillar || 'Social',
      tags: tags || [],
      featuredImage: featuredImage || (file ? { url: `/uploads/${file.filename}` } : undefined),
      author: req.body.author || 'Ashamei Foundation',
      status: isDraft ? StatusEnum.Draft : StatusEnum.Pending,
      isFeatured: false,
      metaDescription: metaDescription || '',
      excerpt: excerpt || '',
      totalLikes: 0,
      totalComments: 0,
      likes: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    inMemoryBlogs.unshift(newBlog as any);
    return res.status(201).json({ success: true, data: newBlog });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/admin/blogs/:id — Full update
router.put('/blogs/:id', adminAuthMiddleware, upload.single('document'), async (req: Request, res: Response) => {
  try {
    parseBodyData(req);
    const { id } = req.params;
    const blogUpdates = { ...req.body };
    const file = req.file;

    // Parse tags
    if (typeof blogUpdates.tags === 'string') {
      try { blogUpdates.tags = JSON.parse(blogUpdates.tags); } catch { blogUpdates.tags = blogUpdates.tags.split(',').map((t: string) => t.trim()).filter(Boolean); }
    }

    if (file) {
      blogUpdates.featuredImage = { url: `/uploads/${file.filename}`, key: file.filename };
    }

    // Set approvedAt when transitioning to approved
    if (blogUpdates.status === StatusEnum.Approved) {
      blogUpdates.approvedAt = new Date();
    }

    // Clean up the data field if present
    delete blogUpdates.data;

    if (isDbConnected() && mongoose.Types.ObjectId.isValid(id)) {
      const editedBlog = await Blog.findByIdAndUpdate(id, blogUpdates, { new: true });
      if (editedBlog) return res.json({ editedBlog });
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }

    const idx = inMemoryBlogs.findIndex(b => b._id === id);
    if (idx !== -1) {
      inMemoryBlogs[idx] = { ...inMemoryBlogs[idx], ...blogUpdates, updatedAt: new Date().toISOString() };
      return res.json({ editedBlog: inMemoryBlogs[idx] });
    }
    return res.status(404).json({ success: false, message: 'Blog not found' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// PATCH /api/admin/blogs/:id — Partial update (status change, featured toggle)
router.patch('/blogs/:id', adminAuthMiddleware, upload.single('document'), async (req: Request, res: Response) => {
  try {
    parseBodyData(req);
    const { id } = req.params;
    const blogUpdates = { ...req.body };
    const file = req.file;

    // Parse tags if present
    if (typeof blogUpdates.tags === 'string') {
      try { blogUpdates.tags = JSON.parse(blogUpdates.tags); } catch { blogUpdates.tags = blogUpdates.tags.split(',').map((t: string) => t.trim()).filter(Boolean); }
    }

    if (file) {
      blogUpdates.featuredImage = { url: `/uploads/${file.filename}`, key: file.filename };
    }

    if (blogUpdates.status === StatusEnum.Approved) {
      blogUpdates.approvedAt = new Date();
    }

    delete blogUpdates.data;

    if (isDbConnected() && mongoose.Types.ObjectId.isValid(id)) {
      const existing = await Blog.findById(id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Blog not found' });
      }
      const editedBlog = await Blog.findByIdAndUpdate(id, blogUpdates, { new: true });
      return res.json({ editedBlog });
    }

    const idx = inMemoryBlogs.findIndex(b => b._id === id);
    if (idx !== -1) {
      inMemoryBlogs[idx] = { ...inMemoryBlogs[idx], ...blogUpdates, updatedAt: new Date().toISOString() };
      return res.json({ editedBlog: inMemoryBlogs[idx] });
    }
    return res.status(404).json({ success: false, message: 'Blog not found' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/admin/blogs/:id — Soft delete (set status to deleted)
router.delete('/blogs/:id', adminAuthMiddleware, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (isDbConnected() && mongoose.Types.ObjectId.isValid(id)) {
      const existing = await Blog.findById(id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Blog not found' });
      }
      await Blog.findByIdAndUpdate(id, { status: StatusEnum.Deleted });
      return res.json({ success: true, message: 'Blog status updated successfully' });
    }

    const idx = inMemoryBlogs.findIndex(b => b._id === id);
    if (idx !== -1) {
      (inMemoryBlogs[idx] as any).status = StatusEnum.Deleted;
      return res.json({ success: true, message: 'Blog status updated successfully' });
    }
    return res.status(404).json({ success: false, message: 'Blog not found' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/admin/blogs/:blogId/comment — Admin post comment
router.post('/blogs/:blogId/comment', adminAuthMiddleware, async (req: Request, res: Response) => {
  try {
    const { blogId } = req.params;
    const { text } = req.body;

    if (!text) {
      return res.status(400).json({ success: false, message: 'Comment text is required' });
    }

    if (isDbConnected() && mongoose.Types.ObjectId.isValid(blogId)) {
      const blog = await Blog.findById(blogId);
      if (!blog) {
        return res.status(404).json({ success: false, message: 'Blog not found' });
      }

      const newComment = await Comment.create({
        blogId,
        user: req.user?._id,
        text,
      });

      await Blog.findByIdAndUpdate(blogId, { $inc: { totalComments: 1 } });

      return res.status(201).json({
        success: true,
        data: { comments: [newComment] },
        message: 'Comment added successfully',
      });
    }

    // In-memory fallback
    return res.status(201).json({
      success: true,
      data: { comments: [{ _id: 'comment-' + Date.now(), blogId, name: req.user?.fullname || 'Admin', text, createdAt: new Date().toISOString() }] },
      message: 'Comment added successfully',
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

export default router;

