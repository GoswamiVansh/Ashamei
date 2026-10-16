import { apiFetch } from '../../utils/apiFetch';
import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, Eye, CheckCircle, XCircle, Trash2, Star, Edit, ChevronRight, X, AlertCircle, Loader2 } from "lucide-react";
import type { BlogPost } from "../../components/Blog/types";
import { PostStatus } from "../../components/Blog/types";
import { API_BASE } from "../../utils/config";
import Pagination from "../../components/Pagination";
import BlogAttachments from './BlogAttachments';
import getStatusColor from "../../utils/getStatusColor";
import resolveMediaUrl from '../../utils/mediaUrl';

const AdminBlogs = () => {
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [search, setSearch] = useState("");
  const limit = 10;

  const [selectedBlog, setSelectedBlog] = useState<BlogPost | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const actionInFlight = useRef(false);
  const fetchVersion = useRef(0);
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isPreviewOpen || typeof document === 'undefined') return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    previewRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !actionInFlight.current) setIsPreviewOpen(false);
      if (event.key !== 'Tab') return;
      const controls = previewRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), [tabindex="0"]');
      if (!controls?.length) { event.preventDefault(); return; }
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === previewRef.current)) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === previewRef.current)) {
        event.preventDefault(); first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus();
    };
  }, [isPreviewOpen]);

  const fetchBlogs = async () => {
    const version = ++fetchVersion.current;
    setLoading(true);
    setLoadError('');
    try {
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        // Admin gets all non-deleted statuses
        status: `${PostStatus.Approved},${PostStatus.Pending},${PostStatus.Draft},${PostStatus.Rejected}`,
      });

      if (search) queryParams.append("search", search);

      const res = await apiFetch(`${API_BASE}/admin/blogs?${queryParams}`, {
        credentials: "include",
      });
      const data = await res.json();
      if (version !== fetchVersion.current) return;
      if (!res.ok) throw new Error(data.message || 'Could not load stories');

      if (data.data) {
        setBlogs(data.data);
        setTotalItems(data.meta?.total || 0);
      }
    } catch (error) {
      if (version !== fetchVersion.current) return;
      console.error("Failed to fetch admin blogs:", error);
      setLoadError('Stories could not be loaded. Please try again.');
    } finally {
      if (version === fetchVersion.current) setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      fetchBlogs();
    }, 500);
    return () => { clearTimeout(delayDebounce); fetchVersion.current++; };
  }, [page, search]);

  const handleAction = async (id: string, action: string, updates: Partial<BlogPost> = {}) => {
    if (actionInFlight.current) return;
    actionInFlight.current = true;
    setActionLoading(true);
    setActionError('');
    try {
      let response: Response;
      if (action === "delete") {
        response = await apiFetch(`${API_BASE}/admin/blogs/${id}`, {
          method: "DELETE",
          credentials: "include",
        });
      } else {
        const formData = new FormData();
        formData.append("data", JSON.stringify(updates));

        response = await apiFetch(`${API_BASE}/admin/blogs/${id}`, {
          method: "PATCH",
          credentials: "include",
          body: formData,
        });
      }

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || 'The change could not be saved');
      }
      // Update local state only after the server confirms persistence.
      if (action === "delete") {
        setBlogs(previous => previous.filter(b => b._id !== id));
        setTotalItems(previous => Math.max(0, previous - 1));
        if (selectedBlog?._id === id) setIsPreviewOpen(false);
        if (blogs.length === 1 && page > 1) setPage(page - 1);
        else await fetchBlogs();
      } else {
        setBlogs(previous => previous.map(b => b._id === id ? { ...b, ...updates } : b));
        if (selectedBlog?._id === id) {
          setSelectedBlog({ ...selectedBlog, ...updates });
        }
      }
    } catch (error) {
      console.error(`Failed to ${action} blog:`, error);
      setActionError(error instanceof Error ? error.message : 'The change could not be saved. Please try again.');
    } finally {
      actionInFlight.current = false;
      setActionLoading(false);
    }
  };

  const renderPreview = () => {
    if (!selectedBlog) return null;
    const isPending = selectedBlog.status === PostStatus.Pending;
    return (
      <div ref={previewRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={isPending ? 'Review submission' : 'Post details'} className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
        <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden my-auto">
          <div className="flex items-center justify-between p-6 border-b border-gray-100">
            <div><h2 className="text-xl font-black text-slate-900 flex items-center gap-3">
              {isPending ? 'Review Submission' : 'Post Details'}
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold text-white uppercase tracking-wider ${getStatusColor(selectedBlog.status)}`}>{selectedBlog.status}</span>
            </h2></div>
            <button aria-label="Close preview" disabled={actionLoading} onClick={() => setIsPreviewOpen(false)} className="p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 rounded-full transition-colors"><X size={20} /></button>
          </div>
          <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-gray-50/50">
            <div className="max-w-2xl mx-auto bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
              <div className="p-6 sm:p-8 border-b border-gray-100 text-center">
                <div className="flex justify-center gap-2 mb-4"><span className="px-3 py-1 rounded-full text-xs font-bold text-orange-600 bg-orange-50">{selectedBlog.category}</span><span className="px-3 py-1 rounded-full text-xs font-bold text-teal-600 bg-teal-50">{selectedBlog.impactPillar}</span></div>
                <h3 className="text-2xl sm:text-3xl font-black text-slate-900 mb-6">{selectedBlog.title}</h3>
                <p className="text-sm text-slate-500"><span className="font-bold text-slate-700">{selectedBlog.author?.fullname}</span> • {new Date(selectedBlog.createdAt).toLocaleDateString()}</p>
              </div>
              <div className="aspect-[21/9] bg-gray-100 w-full overflow-hidden">
                <img src={resolveMediaUrl(typeof selectedBlog.featuredImage === 'string' ? selectedBlog.featuredImage : selectedBlog.featuredImage?.url || (selectedBlog as any).image)} alt="Cover" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=800&q=80'; }} />
              </div>
              <div className="px-6"><BlogAttachments post={selectedBlog} admin /></div>
              <div className="p-6 sm:p-8">{selectedBlog.content ? <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: selectedBlog.content }} /> : <p>{selectedBlog.excerpt}</p>}</div>
            </div>
            <div className="max-w-2xl mx-auto mt-6 bg-white border border-orange-100 rounded-xl p-6 shadow-sm">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2"><AlertCircle size={16} className="text-orange-500" />{isPending ? 'Moderation Controls' : 'Publishing Controls'}</h3>
              {actionError && <p role="alert" className="mb-4 text-sm text-red-700">{actionError}</p>}
              <label className="flex items-center gap-3 p-3 bg-gray-50 border border-gray-200 rounded-lg cursor-pointer hover:bg-orange-50/50 transition-colors mb-6">
                <input type="checkbox" checked={selectedBlog.isFeatured} onChange={(e) => handleAction(selectedBlog._id, 'update', { isFeatured: e.target.checked })} disabled={actionLoading} className="w-4 h-4 text-orange-500 rounded focus:ring-orange-500" />
                <span className="text-sm font-bold text-slate-700 flex items-center gap-1.5"><Star size={16} className={selectedBlog.isFeatured ? 'text-orange-500 fill-orange-500' : 'text-gray-400'} />Feature this post (appears in Editor's Choice)</span>
              </label>
              {isPending ? <div className="flex flex-col sm:flex-row gap-3">
                <button onClick={() => handleAction(selectedBlog._id, 'update', { status: PostStatus.Approved })} disabled={actionLoading} className="flex-1 bg-green-500 hover:bg-green-600 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50"><CheckCircle size={18} />Approve & Publish</button>
                <button onClick={() => handleAction(selectedBlog._id, 'update', { status: PostStatus.Rejected })} disabled={actionLoading} className="flex-1 bg-gray-100 hover:bg-gray-200 text-slate-700 font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50 border border-gray-200"><XCircle size={18} />Reject Submission</button>
              </div> : <div className="flex gap-3">
                {(selectedBlog.status === PostStatus.Draft || selectedBlog.status === PostStatus.Rejected) && <button onClick={() => handleAction(selectedBlog._id, 'update', { status: PostStatus.Approved })} disabled={actionLoading} className="flex-1 bg-[#042F2E] hover:bg-teal-900 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50"><CheckCircle size={18} />Publish</button>}
                {selectedBlog.status === PostStatus.Approved && <button onClick={() => handleAction(selectedBlog._id, 'update', { status: PostStatus.Draft })} disabled={actionLoading} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50"><Eye size={18} />Unpublish to Draft</button>}
                <button onClick={() => { if (window.confirm('Are you sure you want to delete this blog?')) handleAction(selectedBlog._id, 'delete'); }} disabled={actionLoading} className="flex-1 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50"><Trash2 size={18} />Delete Blog</button>
              </div>}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
      <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
        <div>
          <h3 className="text-lg font-black text-slate-900 flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-orange-500" />Stories & Blogs</h3>
          <p className="text-xs font-bold text-slate-500 mt-1">Manage {totalItems} total submissions and drafts</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" aria-label="Search stories" placeholder="Search title or tags..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium focus:outline-none focus:border-orange-500 transition-colors w-full sm:w-64 shadow-sm" />
          </div>
          <Link to="/addBlog" aria-label="New Post" className="flex min-h-11 items-center justify-center gap-1.5 px-4 py-2 bg-orange-500 text-teal-950 font-bold text-sm rounded-lg hover:bg-orange-400 transition-colors shadow-sm shrink-0"><Plus size={16} /><span className="hidden sm:inline">New Post</span></Link>
        </div>
      </div>
      {loadError && <div role="alert" className="p-4 text-sm text-red-700">{loadError} <button onClick={fetchBlogs} className="underline font-bold">Retry</button></div>}
      {!isPreviewOpen && actionError && <p role="alert" className="p-4 text-sm text-red-700">{actionError}</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead><tr className="bg-slate-50 text-slate-600 text-[10px] font-black uppercase tracking-wider border-b border-slate-200"><th className="p-4 pl-6">Publication</th><th className="p-4 text-center">Status</th><th className="p-4 text-center">Featured</th><th className="p-4">Submitted</th><th className="p-4 text-right pr-6">Action</th></tr></thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {loading ? <tr><td colSpan={5} className="p-12 text-center text-slate-400 font-bold"><Loader2 size={24} className="animate-spin mx-auto mb-2" />Loading blogs...</td></tr> : blogs.length === 0 ? <tr><td colSpan={5} className="p-12 text-center text-slate-400 font-bold">No blogs found.</td></tr> : blogs.map((blog) => (
              <tr key={blog._id} className="hover:bg-slate-50/50 transition-colors group">
                <td className="p-4 pl-6"><div className="flex items-center gap-4 max-w-sm">
                  <div className="w-12 h-12 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0 border border-gray-200 shadow-sm"><img src={resolveMediaUrl(typeof blog.featuredImage === 'string' ? blog.featuredImage : blog.featuredImage?.url || (blog as any).image)} alt="" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=100&q=80'; }} /></div>
                  <div className="min-w-0"><div className="font-bold text-slate-900 truncate group-hover:text-orange-600 transition-colors">{blog.title}</div><div className="text-xs text-slate-400 font-medium truncate">by {blog.author?.fullname} • {blog.category}</div></div>
                </div></td>
                <td className="p-4 text-center"><span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider text-white ${getStatusColor(blog.status)} shadow-sm`}>{blog.status}</span></td>
                <td className="p-4 text-center"><button aria-label={`${blog.isFeatured ? 'Unfeature' : 'Feature'} ${blog.title}`} aria-pressed={blog.isFeatured} onClick={() => handleAction(blog._id, 'update', { isFeatured: !blog.isFeatured })} disabled={actionLoading} className="p-1.5 rounded-full hover:bg-orange-50 transition-colors inline-flex disabled:opacity-50"><Star size={16} className={blog.isFeatured ? 'text-orange-500 fill-orange-500' : 'text-gray-300'} /></button></td>
                <td className="p-4 whitespace-nowrap text-slate-600 font-medium text-xs">{new Date(blog.createdAt).toLocaleDateString()}</td>
                <td className="p-4 text-right pr-6">
                  <Link to="/addBlog" state={{ editBlog: blog }} aria-label={`Edit ${blog.title}`} className="inline-flex items-center gap-1 px-3 py-1.5 mr-2 bg-white border border-slate-200 text-slate-700 hover:text-orange-600 rounded-lg text-xs font-bold"><Edit size={14} /> Edit</Link>
                  <button onClick={() => { setActionError(''); setSelectedBlog(blog); setIsPreviewOpen(true); }} aria-label={`View ${blog.title}`} className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 hover:text-orange-600 hover:border-orange-200 hover:bg-orange-50 rounded-lg text-xs font-bold transition-all shadow-sm"><Eye size={14} />View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!loading && totalItems > limit && <div className="p-4 border-t border-slate-100 flex justify-center bg-slate-50/50"><Pagination currentPage={page} totalItems={totalItems} limit={limit} onPageChange={setPage} /></div>}
      {isPreviewOpen && renderPreview()}
    </div>
  );
};

export default AdminBlogs;
