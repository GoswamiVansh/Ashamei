import { Router, Request, Response } from 'express';
import Reel from '../models/Reel';
import Resource from '../models/Resource';
import Review from '../models/Review';
import mongoose from 'mongoose';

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

const isDbConnected = () => mongoose.connection.readyState === 1;

/* ========================================================================== */
/*                                REELS CRUD                                  */
/* ========================================================================== */
router.get('/reels', async (_req: Request, res: Response) => {
  try {
    if (isDbConnected()) {
      const reels = await Reel.find().sort({ createdAt: -1 });
      if (reels.length > 0) return res.json({ success: true, data: reels });
    }
    return res.json({ success: true, data: inMemoryReels });
  } catch (error) {
    return res.json({ success: true, data: inMemoryReels });
  }
});

router.post('/reels', async (req: Request, res: Response) => {
  try {
    const { title, category, location, thumbnailUrl, videoUrl, views } = req.body;
    if (isDbConnected()) {
      const newReel = await Reel.create({ title, category, location, thumbnailUrl, videoUrl, views });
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
      views: views || '10K views',
      createdAt: new Date().toISOString()
    };
    inMemoryReels.unshift(newReel);
    return res.status(201).json({ success: true, data: newReel });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/reels/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (isDbConnected() && mongoose.Types.ObjectId.isValid(id)) {
      const updated = await Reel.findByIdAndUpdate(id, req.body, { new: true });
      if (updated) return res.json({ success: true, data: updated });
    }
    const idx = inMemoryReels.findIndex(r => r._id === id);
    if (idx !== -1) {
      inMemoryReels[idx] = { ...inMemoryReels[idx], ...req.body };
      return res.json({ success: true, data: inMemoryReels[idx] });
    }
    return res.status(404).json({ success: false, message: 'Reel not found' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/reels/:id', async (req: Request, res: Response) => {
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
router.get('/resources', async (_req: Request, res: Response) => {
  try {
    if (isDbConnected()) {
      const resources = await Resource.find().sort({ createdAt: -1 });
      if (resources.length > 0) return res.json({ success: true, data: resources });
    }
    return res.json({ success: true, data: inMemoryResources });
  } catch (error) {
    return res.json({ success: true, data: inMemoryResources });
  }
});

router.post('/resources', async (req: Request, res: Response) => {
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

router.put('/resources/:id', async (req: Request, res: Response) => {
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

router.delete('/resources/:id', async (req: Request, res: Response) => {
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
router.get('/reviews', async (_req: Request, res: Response) => {
  try {
    if (isDbConnected()) {
      const reviews = await Review.find().sort({ createdAt: -1 });
      if (reviews.length > 0) return res.json({ success: true, data: reviews });
    }
    return res.json({ success: true, data: inMemoryReviews });
  } catch (error) {
    return res.json({ success: true, data: inMemoryReviews });
  }
});

router.post('/reviews', async (req: Request, res: Response) => {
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

router.put('/reviews/:id', async (req: Request, res: Response) => {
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

router.delete('/reviews/:id', async (req: Request, res: Response) => {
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

export default router;
