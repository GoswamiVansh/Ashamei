import { apiFetch } from '../utils/apiFetch';
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Loader2 } from "lucide-react";
import BlogCard from "../components/Blog/BlogCard";
import Pagination from "../components/Pagination";
import ConfirmationModal from "../components/ConfirmationModal";
import type { BlogPost } from "../components/Blog/types";
import { PostStatus } from "../components/Blog/types";

import { useUser } from "../context/userContext";
import { API_BASE } from "../utils/config";

const MyBlogs = () => {
  const navigate = useNavigate();
  const { user, isLoading } = useUser();
  const [activeTab, setActiveTab] = useState<PostStatus>(PostStatus.All);
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const limit = 8;

  // Modals state
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string | null }>({
    isOpen: false,
    id: null,
  });

  useEffect(() => {
    if (!isLoading && !user) {
      navigate("/login");
    }
  }, [user, isLoading, navigate]);

  const fetchBlogs = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });
      
      if (activeTab !== PostStatus.All) {
        queryParams.append("status", activeTab);
      } else {
        queryParams.append("status", `${PostStatus.Approved},${PostStatus.Pending},${PostStatus.Draft},${PostStatus.Rejected}`);
      }

      // Fetch user's own blogs using withCredentials
      const res = await apiFetch(`${API_BASE}/blogs/me?${queryParams}`, {
        credentials: "include",
      });
      const data = await res.json();
      
      if (data.data) {
        setBlogs(data.data);
        setTotalItems(data.meta?.total || 0);
      }
    } catch (error) {
      console.error("Failed to fetch user blogs:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBlogs();
  }, [activeTab, page, user]);

  const handleEdit = (post: BlogPost) => {
    navigate("/addBlog", { state: { editBlog: post } });
  };

  const handleDelete = (id: string) => {
    setDeleteModal({ isOpen: true, id });
  };

  const confirmDelete = async () => {
    if (!deleteModal.id) return;
    
    try {
      const res = await apiFetch(`${API_BASE}/blogs/${deleteModal.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      
      const data = await res.json();
      if (data.success) {
        setDeleteModal({ isOpen: false, id: null });
        fetchBlogs(); // Refresh list
      }
    } catch (error) {
      console.error("Failed to delete blog:", error);
    }
  };

  const tabs = [
    { id: PostStatus.All, label: "All Posts" },
    { id: PostStatus.Approved, label: "Published" },
    { id: PostStatus.Pending, label: "Under Review" },
    { id: PostStatus.Draft, label: "Drafts" },
    { id: PostStatus.Rejected, label: "Needs Work" },
  ];

  return (
    <div className="min-h-screen bg-[#F9FAFB] font-sans pt-20 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
          <div>
            <h1 className="text-3xl font-black text-[#042F2E] mb-2">My Stories</h1>
            <p className="text-gray-500 text-sm">
              Manage your drafts, submissions, and published articles.
            </p>
          </div>
          
          <Link
            to="/addBlog"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-orange-500 text-white text-sm font-bold rounded-lg hover:bg-orange-600 shadow-sm transition-colors"
          >
            <Plus size={18} />
            Write New Story
          </Link>
        </div>

        {/* Tabs */}
        <div className="flex overflow-x-auto hide-scrollbar mb-8 border-b border-gray-200">
          <div className="flex gap-8">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setPage(1);
                }}
                className={`pb-4 text-sm font-bold whitespace-nowrap transition-colors relative ${
                  activeTab === tab.id
                    ? "text-orange-600"
                    : "text-gray-500 hover:text-gray-900"
                }`}
              >
                {tab.label}
                {activeTab === tab.id && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-500 rounded-t-full" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white rounded-2xl h-96 border border-gray-100 flex flex-col">
                <div className="w-full h-48 bg-gray-200 rounded-t-2xl" />
                <div className="p-4 flex-1 flex flex-col gap-3">
                  <div className="w-20 h-4 bg-gray-200 rounded" />
                  <div className="w-full h-6 bg-gray-200 rounded" />
                  <div className="w-full h-12 bg-gray-200 rounded mt-2" />
                </div>
              </div>
            ))}
          </div>
        ) : blogs.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {blogs.map((post) => (
                <BlogCard 
                  key={post._id} 
                  post={post} 
                  isAdmin={true} 
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                />
              ))}
            </div>

            <Pagination
              currentPage={page}
              totalItems={totalItems}
              limit={limit}
              onPageChange={setPage}
            />
          </>
        ) : (
          <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-16 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
              <Plus size={24} className="text-gray-400" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">No posts found</h3>
            <p className="text-gray-500 text-sm max-w-sm mb-6">
              You haven't created any posts in this category yet. Start writing your first story!
            </p>
            <Link
              to="/addBlog"
              className="px-5 py-2 bg-orange-500 text-white text-sm font-bold rounded-lg hover:bg-orange-600 transition-colors"
            >
              Start Writing
            </Link>
          </div>
        )}
      </div>

      <ConfirmationModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, id: null })}
        onConfirm={confirmDelete}
        title="Delete Post"
        description="Are you sure you want to move this post to trash? This action cannot be undone."
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
};

export default MyBlogs;
