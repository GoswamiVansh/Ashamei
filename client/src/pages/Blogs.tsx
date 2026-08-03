import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Search, Plus } from "lucide-react";
import BlogCard from "../components/Blog/BlogCard";
import BlogFilter from "../components/Blog/BlogFilter";
import FeaturedPosts from "../components/Blog/FeaturedPosts";
import Pagination from "../components/Pagination";
import { useUser } from "../context/userContext";
import type { BlogPost } from "../components/Blog/types";

const Blogs = () => {
  const { user } = useUser();
  const [search, setSearch] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const limit = 6;

  const fetchBlogs = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });
      
      if (search) queryParams.append("search", search);
      if (selectedCategories.length > 0) {
        queryParams.append("category", selectedCategories.join(","));
      }

      const res = await fetch(`http://localhost:5000/api/blogs?${queryParams}`);
      const data = await res.json();
      
      if (data.data) {
        setPosts(data.data);
        setTotalItems(data.meta?.total || 0);
      }
    } catch (error) {
      console.error("Failed to fetch blogs:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBlogs();
  }, [page, search, selectedCategories]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchBlogs();
  };

  const toggleCategory = (categoryId: string) => {
    setSelectedCategories((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId]
    );
    setPage(1);
  };

  const clearFilters = () => {
    setSelectedCategories([]);
    setSearch("");
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] font-sans pt-20">
      {/* Hero Section */}
      <section className="bg-[#042F2E] text-white pt-16 pb-24 sm:pt-24 sm:pb-32 relative overflow-hidden">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-4">
          <span className="bg-orange-500/20 text-orange-300 border border-orange-500/30 text-xs font-extrabold uppercase tracking-widest px-4 py-1.5 rounded-full inline-block">
            Field Insights & Perspectives
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight">
            Our <span className="text-orange-400">Blog & Stories</span>
          </h1>
          <p className="text-teal-100/90 text-lg sm:text-xl max-w-3xl mx-auto leading-relaxed">
            In-depth articles, research perspectives, case studies, and grassroots narratives written by our field directors, community organizers, and volunteers across India.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 sm:-mt-16 relative z-20 pb-20">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar */}
          <div className="w-full lg:w-1/4 space-y-6">
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
              <form onSubmit={handleSearch} className="relative">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  placeholder="Search articles..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white transition-colors text-sm font-medium"
                />
              </form>
            </div>

            <div className="sticky top-24">
              <BlogFilter
                selectedCategories={selectedCategories}
                onCategoryToggle={toggleCategory}
                onClear={clearFilters}
              />
            </div>
          </div>

          {/* Feed */}
          <div className="w-full lg:w-3/4">
            {!search && selectedCategories.length === 0 && page === 1 && (
              <FeaturedPosts layout="list" />
            )}

            <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="text-2xl font-black text-[#042F2E] flex items-center gap-3">
                Latest Articles
                <div className="h-px bg-gray-200 flex-1 ml-4 hidden sm:block" />
              </h2>
              <Link
                to={user ? "/addBlog" : "/login"}
                className="inline-flex items-center gap-2 px-5 py-2 bg-orange-500 text-white text-sm font-bold rounded-lg hover:bg-orange-600 shadow-sm transition-colors whitespace-nowrap"
              >
                <Plus size={16} />
                Write a Story
              </Link>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 animate-pulse">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col h-96">
                    <div className="w-full h-48 bg-gray-200" />
                    <div className="p-5 flex-1 flex flex-col gap-3">
                      <div className="w-24 h-3 bg-gray-200 rounded" />
                      <div className="w-full h-6 bg-gray-200 rounded" />
                      <div className="w-3/4 h-6 bg-gray-200 rounded" />
                      <div className="w-full h-16 bg-gray-200 rounded mt-2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : posts.length > 0 ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
                  {posts.map((post) => (
                    <BlogCard key={post._id} post={post} />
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
              <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 text-center">
                <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search size={24} className="text-gray-400" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">No articles found</h3>
                <p className="text-gray-500 max-w-sm mx-auto mb-6">
                  We couldn't find any articles matching your current filters. Try adjusting your search or categories.
                </p>
                <button
                  onClick={clearFilters}
                  className="px-6 py-2 bg-orange-500 text-white font-bold rounded-lg hover:bg-orange-600 transition-colors"
                >
                  Clear all filters
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Blogs;
