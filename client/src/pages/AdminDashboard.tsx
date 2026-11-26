import { apiFetch } from '../utils/apiFetch';
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import AdminBlogs from '../components/Blog/AdminBlogs';
import AdminBlogBanner from '../components/Blog/AdminBlogBanner';
import AdminApplications from '../components/AdminApplications';
import AdminPillarGallery from '../components/AdminPillarGallery';
import AdminDonations from '../components/AdminDonations';
import AdminSubscribers from '../components/AdminSubscribers';
import { useUser } from '../context/userContext';
import { API_BASE, resolveMediaUrl } from '../utils/config';
import '../styles/admin-ui-fixes.css';

// Interfaces
interface ReelItem {
  _id?: string;
  title: string;
  category: string;
  location: string;
  thumbnailUrl: string;
  videoUrl?: string;
  externalLink?: string;
  views?: string;
  createdAt?: string;
}

interface ResourceItem {
  _id?: string;
  title: string;
  resourceType: 'media' | 'award' | 'financial' | 'annual_report' | 'policy' | 'blog';
  dateOrYear: string;
  summaryOrDescription?: string;
  categoryOrTier?: string;
  outletOrSource?: string;
  externalUrl?: string;
  fileUrl?: string;
  fileName?: string;
  createdAt?: string;
}

/** Mirrors the server's default MAX_UPLOAD_MB for resource documents. */
const MAX_RESOURCE_PDF_BYTES = 25 * 1024 * 1024;

interface ReviewItem {
  _id?: string;
  name: string;
  role: string;
  organization: string;
  location?: string;
  comment: string;
  rating: number;
  avatarUrl?: string;
  createdAt?: string;
}

interface BlogItem {
  _id?: string;
  slug: string;
  title: string;
  author: { fullname: string };
  date: string;
  category: string;
  readTime: string;
  image: string;
  excerpt: string;
  tags: string[];
  createdAt?: string;
}

const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isLoading: userLoading, logout } = useUser();

  const [activeTab, setActiveTab] = useState<'reels' | 'resources' | 'reviews' | 'blogs' | 'blogBanner' | 'galleries' | 'applications' | 'donations' | 'subscribers'>(location.state?.tab === 'blogs' ? 'blogs' : 'reels');
  const editorRef = useRef<HTMLDivElement>(null);
  const [reels, setReels] = useState<ReelItem[]>([]);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [blogs, setBlogs] = useState<BlogItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const deletingRef = useRef<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [loadingContent, setLoadingContent] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);

  // Modal States
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    if (!userLoading) {
      if (!user) {
        navigate('/login');
      } else if (user.role !== 'admin') {
        navigate('/');
      }
    }
  }, [user, userLoading, navigate]);

  // Form State
  const [reelForm, setReelForm] = useState<ReelItem>({
    title: '',
    category: 'Healthcare',
    location: 'India',
    thumbnailUrl: '',
    videoUrl: '',
    views: '10K views',
  });
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [videoLink, setVideoLink] = useState('');

  const [resourceForm, setResourceForm] = useState<ResourceItem>({
    title: '',
    resourceType: 'media',
    dateOrYear: '2025',
    summaryOrDescription: '',
    categoryOrTier: 'General',
    outletOrSource: 'Ashamei Foundation',
    externalUrl: '',
    fileUrl: '',
  });
  const [resourceFile, setResourceFile] = useState<File | null>(null);
  const resourceFileInputRef = useRef<HTMLInputElement | null>(null);

  const [reviewForm, setReviewForm] = useState<ReviewItem>({
    name: '',
    role: 'Community Partner',
    organization: 'Village Panchayat',
    location: 'India',
    comment: '',
    rating: 5,
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
  });

  const [blogForm, setBlogForm] = useState<BlogItem>({
    slug: '',
    title: '',
    author: { fullname: '' },
    date: '',
    category: 'Healthcare',
    readTime: '5 min read',
    image: '',
    excerpt: '',
    tags: [],
  });
  const [blogImageFile, setBlogImageFile] = useState<File | null>(null);

  // Read the editable collections only after the admin session is available.
  useEffect(() => {
    if (userLoading || user?.role !== 'admin') return;
    let active = true;
    const fetchAll = async () => {
      setLoadingContent(true);
      setLoadError('');
      try {
        const data = await Promise.all(['reels', 'resources', 'reviews'].map(async (collection) => {
          const response = await apiFetch(`${API_BASE}/admin/${collection}`);
          if (!response.ok) throw new Error('Could not load admin content. Please retry before editing.');
          const result = await response.json();
          if (!Array.isArray(result.data)) throw new Error('The server returned an invalid content list. Please retry.');
          return result.data;
        }));
        if (!active) return;
        setReels(data[0]);
        setResources(data[1]);
        setReviews(data[2]);
      } catch {
        if (active) setLoadError('Could not load admin content. Please retry before editing.');
      } finally {
        if (active) setLoadingContent(false);
      }
    };
    void fetchAll();
    return () => { active = false; };
  }, [user?._id, user?.role, userLoading, loadAttempt]);

  useEffect(() => { setSearchQuery(''); }, [activeTab]);


  useEffect(() => {
    if (!showModal || typeof document === 'undefined') return;
    const container = editorRef.current;
    if (!container) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const controls = () => [...container.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]')].filter(element => element.getClientRects().length > 0);
    (controls()[0] || container).focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !savingRef.current) {
        setShowModal(false);
      }
      if (event.key !== 'Tab') return;
      const elements = controls();
      const first = elements[0]; const last = elements.at(-1);
      if (!first) { event.preventDefault(); container.focus(); return; }
      if (event.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !container.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', handleKey);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', handleKey); previousFocus?.focus(); };
  }, [showModal]);

  // Auth gate. This must sit below every hook call: returning early from above
  // them changes the hook count between renders, which React rejects outright.
  if (userLoading || !user || user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };


  /* ------------------------------------------------------------------------ */
  /*                               CRUD HANDLERS                              */
  /* ------------------------------------------------------------------------ */
  const openCreateModal = () => {
    if (loadingContent || loadError || savingRef.current) return;
    if (activeTab === 'blogs') { navigate('/addBlog'); return; }
    setModalMode('create');
    setEditingId(null);
    if (activeTab === 'reels') {
      setReelForm({ title: '', category: 'Healthcare', location: 'India', thumbnailUrl: '', videoUrl: '', views: '10K views' });
      setVideoFile(null);
      setThumbnailFile(null);
      setVideoLink('');
    } else if (activeTab === 'resources') {
      setResourceForm({ title: '', resourceType: 'media', dateOrYear: String(new Date().getFullYear()), summaryOrDescription: '', categoryOrTier: 'General', outletOrSource: 'Ashamei Foundation', externalUrl: '', fileUrl: '' });
      setResourceFile(null);
    } else {
      setReviewForm({ name: '', role: 'Community Partner', organization: 'Village Panchayat', location: 'India', comment: '', rating: 5, avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80' });
    }
    setShowModal(true);
  };

  const openEditModal = (item: any) => {
    if (loadingContent || loadError || savingRef.current || deletingRef.current) return;
    setModalMode('edit');
    setEditingId(item._id);
    if (activeTab === 'reels') {
      setReelForm(item);
      setVideoFile(null);
      setThumbnailFile(null);
      setVideoLink(item.externalLink || '');
    } else if (activeTab === 'resources') {
      setResourceForm(item);
      setResourceFile(null);
    } else if (activeTab === 'blogs') {
      setBlogForm(item);
      setBlogImageFile(null);
    } else {
      setReviewForm(item);
    }
    setShowModal(true);
  };

  /** Turns a failed response into something an administrator can act on. */
  const describeFailure = async (res: Response, action: string): Promise<string> => {
    let detail = '';
    try {
      const body = await res.json();
      detail = body?.message || body?.error || '';
    } catch {
      // Non-JSON error body — the status code is all we have.
    }
    if (res.status === 401) return `Your session expired. Sign in again to ${action}.`;
    if (res.status === 403) return `You do not have permission to ${action}.`;
    if (res.status === 503) return `The database is unavailable — nothing was saved.`;
    return `Could not ${action}${detail ? `: ${detail}` : ` (HTTP ${res.status})`}. Nothing was saved.`;
  };

  /** Resources go as multipart so an attached PDF travels with the record. */
  const buildResourceFormData = () => {
    const formData = new FormData();
    (['title', 'resourceType', 'dateOrYear', 'summaryOrDescription', 'categoryOrTier', 'outletOrSource', 'externalUrl', 'fileUrl'] as const)
      .forEach(key => formData.append(key, resourceForm[key] ?? ''));
    if (resourceFile) formData.append('documentFile', resourceFile);
    return formData;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    const endpoint = `${API_BASE}/admin/${activeTab}`;
    const singular = activeTab.slice(0, -1);
    const payload = activeTab === 'reels' ? reelForm : activeTab === 'resources' ? resourceForm : activeTab === 'blogs' ? blogForm : reviewForm;

    try {
      if (modalMode === 'create') {
        let res;
        if (activeTab === 'reels') {
          const formData = new FormData();
          formData.append('title', reelForm.title);
          formData.append('category', reelForm.category);
          formData.append('location', reelForm.location);
          formData.append('views', reelForm.views || '10K views');
          formData.append('videoLink', videoLink.trim());
          if (videoFile) formData.append('videoFile', videoFile);
          if (thumbnailFile) formData.append('thumbnailFile', thumbnailFile);

          res = await apiFetch(endpoint, {
            method: 'POST',
            credentials: 'include',
            body: formData,
          });
        } else if (activeTab === 'resources') {
          res = await apiFetch(endpoint, {
            method: 'POST',
            credentials: 'include',
            body: buildResourceFormData(),
          });
        } else if (activeTab === 'blogs') {
          const formData = new FormData();
          formData.append('slug', blogForm.slug || blogForm.title.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, ''));
          formData.append('title', blogForm.title);
          formData.append('author', JSON.stringify(blogForm.author));
          formData.append('date', blogForm.date || new Date().toLocaleDateString());
          formData.append('category', blogForm.category);
          formData.append('readTime', blogForm.readTime);
          formData.append('excerpt', blogForm.excerpt);
          formData.append('tags', JSON.stringify(blogForm.tags));
          if (blogImageFile) formData.append('imageFile', blogImageFile);

          res = await apiFetch(endpoint, {
            method: 'POST',
            credentials: 'include',
            body: formData,
          });
        } else {
          res = await apiFetch(endpoint, {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
        }

        if (!res.ok) {
          showToast(await describeFailure(res, `create ${singular}`));
          return;
        }

        const { data } = await res.json();
        if (activeTab === 'reels') setReels(prev => [data, ...prev]);
        if (activeTab === 'resources') setResources(prev => [data, ...prev]);
        if (activeTab === 'reviews') setReviews(prev => [data, ...prev]);
        if (activeTab === 'blogs') setBlogs(prev => [data, ...prev]);
        showToast(`New ${singular} added successfully!`);
      } else if (modalMode === 'edit' && editingId) {
        let res;
        if (activeTab === 'reels') {
          const formData = new FormData();
          formData.append('title', reelForm.title);
          formData.append('category', reelForm.category);
          formData.append('location', reelForm.location);
          formData.append('views', reelForm.views || '10K views');
          formData.append('videoLink', videoLink.trim());
          if (videoFile) formData.append('videoFile', videoFile);
          if (thumbnailFile) formData.append('thumbnailFile', thumbnailFile);
          if (reelForm.thumbnailUrl) formData.append('thumbnailUrl', reelForm.thumbnailUrl);
          formData.append('videoUrl', reelForm.videoUrl || '');

          res = await apiFetch(`${endpoint}/${editingId}`, {
            method: 'PUT',
            credentials: 'include',
            body: formData,
          });
        } else if (activeTab === 'resources') {
          res = await apiFetch(`${endpoint}/${editingId}`, {
            method: 'PUT',
            credentials: 'include',
            body: buildResourceFormData(),
          });
        } else if (activeTab === 'blogs') {
          const formData = new FormData();
          formData.append('slug', blogForm.slug || blogForm.title.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, ''));
          formData.append('title', blogForm.title);
          formData.append('author', JSON.stringify(blogForm.author));
          formData.append('date', blogForm.date || new Date().toLocaleDateString());
          formData.append('category', blogForm.category);
          formData.append('readTime', blogForm.readTime);
          formData.append('excerpt', blogForm.excerpt);
          formData.append('tags', JSON.stringify(blogForm.tags));
          if (blogImageFile) formData.append('imageFile', blogImageFile);

          res = await apiFetch(`${endpoint}/${editingId}`, {
            method: 'PUT',
            credentials: 'include',
            body: formData,
          });
        } else {
          res = await apiFetch(`${endpoint}/${editingId}`, {
            method: 'PUT',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
        }

        if (!res.ok) {
          showToast(await describeFailure(res, `update ${singular}`));
          return;
        }

        const jsonRes = await res.json();
        const updated = jsonRes.data ?? jsonRes.editedBlog;
        if (activeTab === 'reels') setReels(prev => prev.map(item => item._id === editingId ? updated : item));
        if (activeTab === 'resources') setResources(prev => prev.map(item => item._id === editingId ? updated : item));
        if (activeTab === 'reviews') setReviews(prev => prev.map(item => item._id === editingId ? updated : item));
        if (activeTab === 'blogs') setBlogs(prev => prev.map(item => item._id === editingId ? updated : item));
        showToast(`${singular} updated successfully!`);
      }
    } catch {
      showToast(`Could not confirm the save. Reload to check before trying again.`);
      return;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
    setShowModal(false);
  };

  const handleDelete = async (id?: string) => {
    const singular = activeTab.slice(0, -1);
    if (!id || deletingRef.current || !window.confirm(`Are you sure you want to delete this ${singular}?`)) return;
    deletingRef.current = id;
    setDeletingId(id);

    // Only drop the row once the server confirms it is gone — removing it
    // optimistically hides a failed delete until the next reload brings it back.
    try {
      const res = await apiFetch(`${API_BASE}/admin/${activeTab}/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) {
        showToast(await describeFailure(res, `delete ${singular}`));
        return;
      }
    } catch {
      showToast('Could not confirm deletion. Reload to check before trying again.');
      return;
    } finally {
      deletingRef.current = null;
      setDeletingId(null);
    }

    if (activeTab === 'reels') setReels(prev => prev.filter(item => item._id !== id));
    if (activeTab === 'resources') setResources(prev => prev.filter(item => item._id !== id));
    if (activeTab === 'reviews') setReviews(prev => prev.filter(item => item._id !== id));
    if (activeTab === 'blogs') setBlogs(prev => prev.filter(item => item._id !== id));
    showToast(`Item deleted successfully.`);
  };

  /* ------------------------------------------------------------------------ */
  /*                               FILTERING                                  */
  /* ------------------------------------------------------------------------ */
  const filteredReels = reels.filter(r => r.title?.toLowerCase().includes(searchQuery.toLowerCase()) || r.category?.toLowerCase().includes(searchQuery.toLowerCase()) || r.location?.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredResources = resources.filter(r => r.title?.toLowerCase().includes(searchQuery.toLowerCase()) || r.resourceType?.toLowerCase().includes(searchQuery.toLowerCase()) || r.outletOrSource?.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredReviews = reviews.filter(r => r.name?.toLowerCase().includes(searchQuery.toLowerCase()) || r.organization?.toLowerCase().includes(searchQuery.toLowerCase()) || r.comment?.toLowerCase().includes(searchQuery.toLowerCase()));



  return (
    <main className="admin-dashboard min-h-screen bg-slate-50 text-slate-800 pt-24 pb-20 px-4 sm:px-6 lg:px-8">
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-24 right-6 z-50 bg-slate-900 text-white font-extrabold px-6 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 border border-slate-700"
          >
            <span className="text-orange-400">✨</span>
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-7xl mx-auto space-y-8">
        {/* Top Header & Stats */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-slate-200">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-600 text-xs font-extrabold uppercase tracking-widest mb-2">
              <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
              <span>Administration</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900">
              Ashamei <span className="text-orange-600">Admin Portal</span>
            </h1>
          </div>

          {/* Quick Stats Banner & Sign Out */}
          <div className="admin-header-actions flex flex-wrap items-center gap-4">
            <div className="admin-header-counts flex items-center gap-4 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <div className="px-3 border-r border-slate-200 text-center">
                <div className="text-2xl font-black text-orange-600">{loadingContent || loadError ? '—' : reels.length}</div>
                <div className="text-[11px] text-slate-500 font-bold uppercase">Reels & Videos</div>
              </div>
              <div className="px-3 border-r border-slate-200 text-center">
                <div className="text-2xl font-black text-teal-700">{loadingContent || loadError ? '—' : resources.length}</div>
                <div className="text-[11px] text-slate-500 font-bold uppercase">Resources</div>
              </div>
              <div className="px-3 text-center">
                <div className="text-2xl font-black text-amber-600">{loadingContent || loadError ? '—' : reviews.length}</div>
                <div className="text-[11px] text-slate-500 font-bold uppercase">Reviews</div>
              </div>
            </div>

            <button
              onClick={logout}
              title="Sign Out"
              className="bg-white hover:bg-red-50 text-red-600 border border-red-200 font-extrabold px-4 py-4 rounded-2xl text-xs flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <span>🔒 Sign Out</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation & Search Toolbar */}
        <div className="admin-content-toolbar flex flex-col items-stretch justify-between gap-4">
          <div className="admin-tab-strip flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
            <button
              onClick={() => setActiveTab('reels')}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all ${activeTab === 'reels'
                  ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
            >
              <span>🎬 Reels & Videos</span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${activeTab === 'reels' ? 'bg-black/20 text-white' : 'bg-slate-100 text-slate-600'}`}>{loadingContent || loadError ? '—' : reels.length}</span>
            </button>
            <button
              onClick={() => setActiveTab('resources')}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all ${activeTab === 'resources'
                  ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
            >
              <span>📂 Resources Content</span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${activeTab === 'resources' ? 'bg-black/20 text-white' : 'bg-slate-100 text-slate-600'}`}>{loadingContent || loadError ? '—' : resources.length}</span>
            </button>
            <button
              onClick={() => setActiveTab('reviews')}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all ${activeTab === 'reviews'
                  ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
            >
              <span>⭐ Reviews & Testimonials</span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${activeTab === 'reviews' ? 'bg-black/20 text-white' : 'bg-slate-100 text-slate-600'}`}>{loadingContent || loadError ? '—' : reviews.length}</span>
            </button>
            <button
              onClick={() => setActiveTab('blogs')}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all whitespace-nowrap ${activeTab === 'blogs'
                  ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
            >
              <span>📝 Blogs & Stories</span>
            </button>
            <button
              onClick={() => setActiveTab('blogBanner')}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all whitespace-nowrap ${activeTab === 'blogBanner'
                  ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
            >
              <span>🖼️ Blog Banner</span>
            </button>
            <button
              onClick={() => setActiveTab('galleries')}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all whitespace-nowrap ${activeTab === 'galleries' ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
            ><span>📸 Thematic Galleries</span></button>
            <button
              onClick={() => setActiveTab('applications')}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all whitespace-nowrap ${activeTab === 'applications' ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
            ><span>📑 Applications</span></button>
            <button
              onClick={() => setActiveTab('donations')}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all whitespace-nowrap ${activeTab === 'donations' ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
            ><span>💳 Contributions</span></button>
            <button
              onClick={() => setActiveTab('subscribers')}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all whitespace-nowrap ${activeTab === 'subscribers' ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
            ><span>✉️ Subscribers</span></button>
          </div>

          <div className={`items-center gap-3 ${activeTab === 'blogBanner' || activeTab === 'galleries' || activeTab === 'applications' || activeTab === 'blogs' || activeTab === 'donations' || activeTab === 'subscribers' ? 'hidden' : 'flex'}`}>
            <div className="relative flex-1 sm:w-72">
              <input
                type="text"
                aria-label={`Search ${activeTab}`}
                placeholder={`Search ${activeTab}...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-orange-500 transition-colors pl-10 shadow-sm font-medium"
              />
              <svg className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            <button
              onClick={openCreateModal}
              disabled={loadingContent || !!loadError}
              className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold px-6 py-3 rounded-xl shadow-lg shadow-orange-500/25 transition-all flex items-center gap-2 text-sm flex-shrink-0"
            >
              <span>+ Add New</span>
            </button>
          </div>
        </div>

        {/* ====================================================================
                                 TAB 5: BLOG BANNER
           ==================================================================== */}
        {(activeTab === 'reels' || activeTab === 'resources' || activeTab === 'reviews') && (
          loadingContent ? <p role="status" className="text-slate-600">Loading admin content…</p> : loadError ? (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
              {loadError}
              <button onClick={() => setLoadAttempt(value => value + 1)} className="ml-3 font-bold underline">Retry</button>
            </div>
          ) : null
        )}
        {activeTab === 'applications' && <AdminApplications />}

        {activeTab === 'donations' && <AdminDonations />}

        {activeTab === 'subscribers' && <AdminSubscribers />}

        {activeTab === 'blogBanner' && <AdminBlogBanner onToast={showToast} />}

        {activeTab === 'galleries' && <AdminPillarGallery onToast={showToast} />}

        {/* ====================================================================
                                    TAB 1: REELS
           ==================================================================== */}
        {activeTab === 'reels' && !loadingContent && !loadError && (
          <div className="bg-white border border-slate-200/90 rounded-3xl overflow-hidden shadow-xl shadow-slate-200/60">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50/60">
              <h3 className="text-lg font-black text-slate-900">🎬 Reels & Videos ({filteredReels.length})</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100/90 text-slate-600 text-xs font-extrabold uppercase tracking-wider border-b border-slate-200">
                    <th className="p-4 pl-6">Thumbnail & Title</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Location</th>
                    <th className="p-4">Views</th>
                    <th className="p-4 text-right pr-6">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredReels.map((reel) => (
                    <tr key={reel._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-4 pl-6 flex items-center gap-4">
                        <img src={resolveMediaUrl(reel.thumbnailUrl, '/ashamei.png')} alt={reel.title} className="w-14 h-20 rounded-xl object-cover border border-slate-200 flex-shrink-0 shadow-sm" />
                        <div>
                          <div className="font-black text-slate-900 text-base">{reel.title}</div>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="px-3 py-1 rounded-full bg-orange-50 text-orange-700 border border-orange-200/80 text-xs font-extrabold uppercase">
                          {reel.category}
                        </span>
                      </td>
                      <td className="p-4 font-bold text-slate-700">📍 {reel.location}</td>
                      <td className="p-4 font-black text-slate-900">{reel.views}</td>
                      <td className="p-4 text-right pr-6 space-x-2">
                        <button
                          disabled={!!deletingId}
                          onClick={() => openEditModal(reel)}
                          className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs transition-colors border border-slate-200"
                        >
                          Edit
                        </button>
                        <button
                          disabled={!!deletingId}
                          onClick={() => handleDelete(reel._id)}
                          className="px-4 py-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-extrabold text-xs transition-colors"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredReels.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-12 text-center text-slate-400 font-bold">
                        No reels matching your search found. Click "+ Add New" to create one!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ====================================================================
                                  TAB 2: RESOURCES
           ==================================================================== */}
        {activeTab === 'resources' && !loadingContent && !loadError && (
          <div className="bg-white border border-slate-200/90 rounded-3xl overflow-hidden shadow-xl shadow-slate-200/60">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50/60">
              <h3 className="text-lg font-black text-slate-900">📂 Resources ({filteredResources.length})</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100/90 text-slate-600 text-xs font-extrabold uppercase tracking-wider border-b border-slate-200">
                    <th className="p-4 pl-6">Title & Summary</th>
                    <th className="p-4">Type</th>
                    <th className="p-4">Date / Year</th>
                    <th className="p-4">Source / Outlet</th>
                    <th className="p-4 text-right pr-6">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredResources.map((res) => (
                    <tr key={res._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-4 pl-6 max-w-md">
                        <div className="font-black text-slate-900 text-base">{res.title}</div>
                        <p className="text-xs text-slate-500 font-medium mt-1 line-clamp-1">{res.summaryOrDescription}</p>
                        {res.fileUrl && (
                          <a href={resolveMediaUrl(res.fileUrl)} target="_blank" rel="noopener noreferrer" className="inline-block mt-1.5 text-xs font-extrabold text-teal-700 hover:text-teal-900 underline break-all">
                            📄 {res.fileName || 'Document'}
                          </a>
                        )}
                      </td>
                      <td className="p-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider border ${res.resourceType === 'media' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                            res.resourceType === 'award' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                              res.resourceType === 'financial' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                                'bg-purple-50 text-purple-700 border-purple-200'
                          }`}>
                          {res.resourceType.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="p-4 font-black text-slate-900">{res.dateOrYear}</td>
                      <td className="p-4 text-slate-700 font-bold">{res.outletOrSource}</td>
                      <td className="p-4 text-right pr-6 space-x-2">
                        <button
                          disabled={!!deletingId}
                          onClick={() => openEditModal(res)}
                          className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs transition-colors border border-slate-200"
                        >
                          Edit
                        </button>
                        <button
                          disabled={!!deletingId}
                          onClick={() => handleDelete(res._id)}
                          className="px-4 py-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-extrabold text-xs transition-colors"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredResources.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-12 text-center text-slate-400 font-bold">
                        No resources found matching your filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ====================================================================
                                   TAB 3: REVIEWS
           ==================================================================== */}
        {activeTab === 'reviews' && !loadingContent && !loadError && (
          <div className="bg-white border border-slate-200/90 rounded-3xl overflow-hidden shadow-xl shadow-slate-200/60">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50/60">
              <h3 className="text-lg font-black text-slate-900">⭐ Community & Donor Reviews ({filteredReviews.length})</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
              {filteredReviews.map((rev) => (
                <div key={rev._id} className="bg-slate-50/60 border border-slate-200/90 rounded-2xl p-6 flex flex-col justify-between shadow-sm hover:shadow-xl hover:border-orange-300 transition-all">
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-4">
                      <div className="flex items-center gap-3">
                        <img src={resolveMediaUrl(rev.avatarUrl || '')} alt={rev.name} className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-md flex-shrink-0" />
                        <div>
                          <h4 className="font-black text-slate-900 text-base leading-tight">{rev.name}</h4>
                          <p className="text-xs text-orange-600 font-extrabold mt-0.5">{rev.role}</p>
                          <p className="text-[11px] font-bold text-slate-500">{rev.organization}</p>
                        </div>
                      </div>
                      <div className="flex text-amber-500 text-sm font-bold">
                        {'★'.repeat(rev.rating || 5)}
                      </div>
                    </div>
                    <p className="text-sm text-slate-700 font-medium leading-relaxed italic border-l-2 border-orange-500 pl-3.5 my-2">
                      "{rev.comment}"
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-slate-200/80 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-500">📍 {rev.location || 'India'}</span>
                    <div className="space-x-2">
                      <button
                        disabled={!!deletingId}
                        onClick={() => openEditModal(rev)}
                        className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 font-extrabold border border-slate-200 transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        disabled={!!deletingId}
                        onClick={() => handleDelete(rev._id)}
                        className="px-3.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-extrabold transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {filteredReviews.length === 0 && (
              <div className="p-12 text-center text-slate-400 font-bold">
                No reviews found. Click "+ Add New" to add a testimonial.
              </div>
            )}
          </div>
        )}

      </div>

      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => { if (!savingRef.current) setShowModal(false); }}
          >
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              ref={editorRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-labelledby="admin-editor-title"
              onClick={(e) => e.stopPropagation()}
              data-admin-editor=""
              className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl space-y-6"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <h3 id="admin-editor-title" className="text-xl font-black text-slate-900">
                  {modalMode === 'create' ? `Create New ${activeTab.slice(0, -1)}` : `Edit ${activeTab.slice(0, -1)}`}
                </h3>
                <button aria-label="Close editor" disabled={saving} onClick={() => { if (!savingRef.current) setShowModal(false); }} className="text-slate-400 hover:text-slate-700 font-extrabold text-lg">✕</button>
              </div>

              <form onSubmit={handleSave}>
                <fieldset disabled={saving} className="space-y-4">
                  {/* Reel Form Fields */}
                  {activeTab === 'reels' && !loadingContent && !loadError && (
                    <>
                      <div>
                        <label htmlFor="admin-field-1" className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">Reel Title</label>
                        <input id="admin-field-1"
                          type="text"
                          required
                          value={reelForm.title}
                          onChange={(e) => setReelForm({ ...reelForm, title: e.target.value })}
                          placeholder="e.g. Mobile Diagnostic Van Reaching Tribal Hamlet"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white font-medium shadow-xs"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="admin-field-2" className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">Category</label>
                          <select id="admin-field-2"
                            value={reelForm.category}
                            onChange={(e) => setReelForm({ ...reelForm, category: e.target.value })}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white font-medium shadow-xs"
                          >
                            <option value="Healthcare">Healthcare</option>
                            <option value="Education">Education</option>
                            <option value="Livelihoods">Livelihoods</option>
                            <option value="CSR & Impact">CSR & Impact</option>
                            <option value="Rural Infrastructure">Rural Infrastructure</option>
                          </select>
                        </div>
                        <div>
                          <label htmlFor="admin-field-3" className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">Location</label>
                          <input id="admin-field-3"
                            type="text"
                            value={reelForm.location}
                            onChange={(e) => setReelForm({ ...reelForm, location: e.target.value })}
                            placeholder="e.g. Gaya District, Bihar"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white font-medium shadow-xs"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 gap-4">
                        <div className="p-4 rounded-xl border border-orange-100 bg-orange-50/50">
                          <label className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">Video Content</label>
                          <p className="text-[10px] text-slate-500 mb-3">Upload a video or paste a YouTube or Instagram link.</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label htmlFor="admin-field-4" className="block text-[11px] font-bold text-slate-500 mb-1">Upload MP4 File</label>
                              <input id="admin-field-4"
                                type="file"
                                accept="video/mp4,video/webm,video/quicktime"
                                ref={videoInputRef}
                                onChange={(e) => { const file = e.target.files?.[0] || null; setVideoFile(file); if (file) setVideoLink(''); }}
                                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-orange-500"
                              />
                              {modalMode === 'edit' && !videoFile && reelForm.videoUrl && !reelForm.videoUrl.includes('youtube') && (
                                <p className="text-[10px] text-green-600 font-bold mt-1">✓ Video currently uploaded</p>
                              )}
                            </div>
                            <div>
                              <label htmlFor="admin-field-5" className="block text-[11px] font-bold text-slate-500 mb-1">Or YouTube / External Link</label>
                              <input id="admin-field-5"
                                type="url"
                                value={videoLink}
                                onChange={(e) => {
                                  setVideoLink(e.target.value);
                                  if (e.target.value.trim()) {
                                    setVideoFile(null);
                                    setReelForm(prev => ({ ...prev, videoUrl: '' }));
                                    if (videoInputRef.current) videoInputRef.current.value = '';
                                  }
                                }}
                                placeholder="https://youtube.com/..."
                                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-orange-500"
                              />
                            </div>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label htmlFor="admin-field-6" className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">Thumbnail Photo (Optional)</label>
                            <input id="admin-field-6"
                              type="file"
                              accept="image/jpeg,image/png,image/gif,image/webp,image/avif"
                              onChange={(e) => setThumbnailFile(e.target.files ? e.target.files[0] : null)}
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-orange-500"
                            />
                            {modalMode === 'edit' && !thumbnailFile && reelForm.thumbnailUrl && (
                              <p className="text-[10px] text-green-600 font-bold mt-1">✓ Thumbnail currently uploaded</p>
                            )}
                          </div>
                          <div>
                            <label htmlFor="admin-field-7" className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">Views Count</label>
                            <input id="admin-field-7"
                              type="text"
                              value={reelForm.views}
                              onChange={(e) => setReelForm({ ...reelForm, views: e.target.value })}
                              placeholder="e.g. 48.2K views"
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white font-medium shadow-xs"
                            />
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Resource Form Fields */}
                  {activeTab === 'resources' && !loadingContent && !loadError && (
                    <>
                      <div>
                        <label htmlFor="admin-field-8" className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">Resource Title</label>
                        <input id="admin-field-8"
                          type="text"
                          required
                          value={resourceForm.title}
                          onChange={(e) => setResourceForm({ ...resourceForm, title: e.target.value })}
                          placeholder="e.g. Annual report 2026"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white font-medium shadow-xs"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="admin-field-9" className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">Resource Type</label>
                          <select id="admin-field-9"
                            value={resourceForm.resourceType}
                            onChange={(e: any) => setResourceForm({ ...resourceForm, resourceType: e.target.value })}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white font-medium shadow-xs"
                          >
                            <option value="media">Press Coverage / Media</option>
                            <option value="award">Award & Recognition</option>
                            <option value="financial">Financial & Audit</option>
                            <option value="annual_report">Annual Report</option>
                            <option value="policy">Policy</option>
                            <option value="blog">Blog</option>
                          </select>
                        </div>
                        <div>
                          <label htmlFor="admin-field-10" className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">Date / Year</label>
                          <input id="admin-field-10"
                            type="text"
                            value={resourceForm.dateOrYear}
                            onChange={(e) => setResourceForm({ ...resourceForm, dateOrYear: e.target.value })}
                            placeholder="e.g. June 2025 / FY 24-25"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white font-medium shadow-xs"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="admin-field-11" className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">Source / Outlet / Issuer</label>
                          <input id="admin-field-11"
                            type="text"
                            value={resourceForm.outletOrSource}
                            onChange={(e) => setResourceForm({ ...resourceForm, outletOrSource: e.target.value })}
                            placeholder="e.g. Press Trust of India / Ministry"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white font-medium shadow-xs"
                          />
                        </div>
                        <div>
                          <label htmlFor="admin-field-12" className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">Category / Tier</label>
                          <input id="admin-field-12"
                            type="text"
                            value={resourceForm.categoryOrTier}
                            onChange={(e) => setResourceForm({ ...resourceForm, categoryOrTier: e.target.value })}
                            placeholder="e.g. Healthcare / Government"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white font-medium shadow-xs"
                          />
                        </div>
                      </div>
                      <div>
                        <label htmlFor="admin-field-13" className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">Summary / Description</label>
                        <textarea id="admin-field-13"
                          rows={3}
                          value={resourceForm.summaryOrDescription}
                          onChange={(e) => setResourceForm({ ...resourceForm, summaryOrDescription: e.target.value })}
                          placeholder="Brief summary of the report or press coverage..."
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white font-medium shadow-xs"
                        />
                      </div>
                    </>
                  )}

                  {activeTab === 'resources' && !loadingContent && !loadError && (
                    <>
                      <div>
                        <label htmlFor="resource-external-url" className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">External URL</label>
                        <input id="resource-external-url" type="url" value={resourceForm.externalUrl || ''}
                          onChange={e => setResourceForm({ ...resourceForm, externalUrl: e.target.value })}
                          placeholder="https://example.org/article"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-orange-500" />
                      </div>
                      <div className="p-4 rounded-xl border border-orange-100 bg-orange-50/50">
                        <span className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">Document (PDF)</span>
                        <p className="text-[10px] text-slate-500 mb-3">Upload a PDF up to 25 MB, or paste a link to a hosted document. An uploaded PDF replaces the current document when you save.</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label htmlFor="resource-document-file" className="block text-[11px] font-bold text-slate-500 mb-1">Upload PDF File</label>
                            <input id="resource-document-file"
                              type="file"
                              accept="application/pdf,.pdf"
                              ref={resourceFileInputRef}
                              onChange={(e) => {
                                const file = e.target.files?.[0] || null;
                                if (file && (file.type !== 'application/pdf' || !/\.pdf$/i.test(file.name) || file.size > MAX_RESOURCE_PDF_BYTES)) {
                                  e.target.value = '';
                                  setResourceFile(null);
                                  showToast('Choose a PDF file no larger than 25 MB.');
                                  return;
                                }
                                setResourceFile(file);
                              }}
                              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-orange-500"
                            />
                          </div>
                          <div>
                            <label htmlFor="resource-file-url" className="block text-[11px] font-bold text-slate-500 mb-1">Or Document URL</label>
                            <input id="resource-file-url" type="text" value={resourceForm.fileUrl || ''}
                              disabled={!!resourceFile}
                              onChange={e => setResourceForm({ ...resourceForm, fileUrl: e.target.value })}
                              placeholder="https://example.org/report.pdf"
                              pattern="(https?://.+|/uploads/[A-Za-z0-9_.-]+)"
                              title="Use an http(s) URL or a path beginning with /uploads/."
                              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-orange-500 disabled:bg-slate-100" />
                          </div>
                        </div>
                        {resourceFile ? (
                          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-slate-700">
                            <span className="break-all">📄 {resourceFile.name} · {(resourceFile.size / 1024 / 1024).toFixed(1)} MB, uploads when you save</span>
                            <button type="button" onClick={() => { setResourceFile(null); if (resourceFileInputRef.current) resourceFileInputRef.current.value = ''; }} className="text-red-600 underline">Clear</button>
                          </p>
                        ) : resourceForm.fileUrl ? (
                          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-green-700">
                            <span>✓ Current document:</span>
                            <a href={resolveMediaUrl(resourceForm.fileUrl)} target="_blank" rel="noopener noreferrer" className="underline text-slate-700 break-all">{resourceForm.fileName || resourceForm.fileUrl}</a>
                            <button type="button" onClick={() => setResourceForm({ ...resourceForm, fileUrl: '', fileName: '' })} className="text-red-600 underline">Remove</button>
                          </p>
                        ) : null}
                      </div>
                    </>
                  )}

                  {/* Review Form Fields */}
                  {activeTab === 'reviews' && !loadingContent && !loadError && (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="admin-field-14" className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">Reviewer Name</label>
                          <input id="admin-field-14"
                            type="text"
                            required
                            value={reviewForm.name}
                            onChange={(e) => setReviewForm({ ...reviewForm, name: e.target.value })}
                            placeholder="e.g. Sunita Devi"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white font-medium shadow-xs"
                          />
                        </div>
                        <div>
                          <label htmlFor="admin-field-15" className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">Role / Designation</label>
                          <input id="admin-field-15"
                            type="text"
                            required
                            value={reviewForm.role}
                            onChange={(e) => setReviewForm({ ...reviewForm, role: e.target.value })}
                            placeholder="e.g. Sarpanch & SHG Leader"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white font-medium shadow-xs"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="admin-field-16" className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">Organization / Panchayat</label>
                          <input id="admin-field-16"
                            type="text"
                            required
                            value={reviewForm.organization}
                            onChange={(e) => setReviewForm({ ...reviewForm, organization: e.target.value })}
                            placeholder="e.g. Gram Panchayat Udaipur"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white font-medium shadow-xs"
                          />
                        </div>
                        <div>
                          <label htmlFor="admin-field-17" className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">Location</label>
                          <input id="admin-field-17"
                            type="text"
                            value={reviewForm.location}
                            onChange={(e) => setReviewForm({ ...reviewForm, location: e.target.value })}
                            placeholder="e.g. Rajasthan"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white font-medium shadow-xs"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="admin-field-18" className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">Star Rating (1-5)</label>
                          <select id="admin-field-18"
                            value={reviewForm.rating}
                            onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white font-medium shadow-xs"
                          >
                            <option value={5}>★★★★★ (5 Stars)</option>
                            <option value={4}>★★★★☆ (4 Stars)</option>
                            <option value={3}>★★★☆☆ (3 Stars)</option>
                            <option value={2}>★★☆☆☆ (2 Stars)</option>
                            <option value={1}>★☆☆☆☆ (1 Star)</option>
                          </select>
                        </div>
                        <div>
                          <label htmlFor="admin-field-19" className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">Avatar Photo URL</label>
                          <input id="admin-field-19"
                            type="url"
                            value={reviewForm.avatarUrl}
                            onChange={(e) => setReviewForm({ ...reviewForm, avatarUrl: e.target.value })}
                            placeholder="https://images.unsplash.com/..."
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white font-medium shadow-xs"
                          />
                        </div>
                      </div>
                      <div>
                        <label htmlFor="admin-field-20" className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">Comment / Testimonial</label>
                        <textarea id="admin-field-20"
                          rows={3}
                          required
                          value={reviewForm.comment}
                          onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                          placeholder="Write the testimonial…"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white font-medium shadow-xs"
                        />
                      </div>
                    </>
                  )}

                  {/* Blog Tab Content handled separately below to avoid form nesting */}

                  <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
                    <button
                      type="button"
                      onClick={() => { if (!savingRef.current) setShowModal(false); }}
                      className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-extrabold shadow-sm transition-colors"
                    >
                      {saving ? 'Saving…' : modalMode === 'create' ? 'Create' : 'Save Changes'}
                    </button>
                  </div>
                </fieldset>
              </form>
            </motion.div>
          </motion.div>
        )}

        {activeTab === 'blogs' && !showModal && <AdminBlogs />}
      </AnimatePresence>
    </main>
  );
};

export default AdminDashboard;
