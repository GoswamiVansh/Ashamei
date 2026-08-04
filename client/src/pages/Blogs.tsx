import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Plus, Search, Send } from "lucide-react";
import BlogHero from "../components/Blog/BlogHero";
import CategoryBar from "../components/Blog/CategoryBar";
import FeaturedStory from "../components/Blog/FeaturedStory";
import ArticleCard from "../components/Blog/ArticleCard";
import BlogStats from "../components/Blog/BlogStats";
import Pagination from "../components/Pagination";
import NewsletterForm from "../components/NewsletterForm";
import { useUser } from "../context/userContext";
import { DEFAULT_BLOG_BANNER, type BlogBanner } from "../components/Blog/constants";
import type { BlogPost } from "../components/Blog/types";

const API_BASE = "http://localhost:5000/api";
const LIMIT = 9; // 3 rows of 3 on desktop

const Blogs = () => {
  const { user } = useUser();

  const [search, setSearch] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [page, setPage] = useState(1);

  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);

  const [featured, setFeatured] = useState<BlogPost | null>(null);

  const [banner, setBanner] = useState<BlogBanner>(DEFAULT_BLOG_BANNER);

  const hasFilters = search.trim() !== "" || selectedCategories.length > 0;
  const showFeatured = !hasFilters && page === 1;

  /* ----------------------------- Banner imagery ---------------------------- */
  useEffect(() => {
    fetch(`${API_BASE}/blog-banner`)
      .then((res) => res.json())
      .then((data) => {
        if (data?.data) setBanner({ ...DEFAULT_BLOG_BANNER, ...data.data });
      })
      .catch(() => setBanner(DEFAULT_BLOG_BANNER));
  }, []);

  /* ----------------------------- Featured story ---------------------------- */
  useEffect(() => {
    fetch(`${API_BASE}/blogs?featured=true&limit=1`)
      .then((r) => r.json())
      .then((data) => setFeatured(data?.data?.[0] || null))
      .catch(() => setFeatured(null));
  }, []);

  /* ------------------------------ Article feed ----------------------------- */
  const fetchBlogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(LIMIT) });
      if (search.trim()) params.append("search", search.trim());
      if (selectedCategories.length > 0) params.append("category", selectedCategories.join(","));

      const res = await fetch(`${API_BASE}/blogs?${params}`);
      const data = await res.json();

      setPosts(data?.data || []);
      setTotalItems(data?.meta?.total || 0);
    } catch (error) {
      console.error("Failed to fetch blogs:", error);
      setPosts([]);
      setTotalItems(0);
    } finally {
      setLoading(false);
    }
  }, [page, search, selectedCategories]);

  useEffect(() => {
    fetchBlogs();
  }, [fetchBlogs]);

  /* -------------------------------- Handlers ------------------------------- */
  const applySearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const toggleCategory = (categoryName: string) => {
    setSelectedCategories((prev) =>
      prev.includes(categoryName) ? prev.filter((name) => name !== categoryName) : [...prev, categoryName]
    );
    setPage(1);
  };

  const clearFilters = () => {
    setSelectedCategories([]);
    setSearch("");
    setPage(1);
  };

  return (
    <main className="min-h-screen bg-[#F9FAFB] font-sans">
      <BlogHero banner={banner} search={search} onSubmit={applySearch} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10 sm:space-y-12">
        {/* Multi-select category filter bar */}
        <CategoryBar
          selectedCategories={selectedCategories}
          onToggle={toggleCategory}
          onClear={clearFilters}
          hasSearch={search.trim() !== ""}
        />

        {/* Featured story — hidden while filtering so results stay the focus */}
        {showFeatured && featured && <FeaturedStory post={featured} />}

        {/* Articles */}
        <section>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5">
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-black text-[#042F2E]">Articles</h2>
              <p className="text-sm text-gray-500 font-medium mt-1">
                {loading
                  ? "Loading articles…"
                  : `${totalItems} ${totalItems === 1 ? "article" : "articles"}${hasFilters ? " match your filters" : " published so far"}`}
              </p>
            </div>

            <Link
              to={user ? "/addBlog" : "/login"}
              className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-orange-500 text-white text-sm font-bold shadow-sm hover:bg-orange-600 transition-colors whitespace-nowrap flex-shrink-0 self-start sm:self-auto"
            >
              <Plus size={16} className="flex-shrink-0" />
              Write a Story
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-[27rem] rounded-2xl bg-gray-100 animate-pulse" />
              ))}
            </div>
          ) : posts.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {posts.map((post) => (
                  <ArticleCard key={post._id} post={post} size="large" />
                ))}
              </div>

              <Pagination currentPage={page} totalItems={totalItems} limit={LIMIT} onPageChange={setPage} />
            </>
          ) : (
            <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-10 sm:p-16 text-center">
              <div className="w-16 h-16 bg-gray-50 border border-gray-100 rounded-full flex items-center justify-center mx-auto mb-5">
                <Search size={24} className="text-gray-400" />
              </div>
              <h3 className="text-lg sm:text-xl font-black text-[#042F2E] mb-2">No articles found</h3>
              <p className="text-gray-500 max-w-sm mx-auto mb-6 leading-relaxed">
                We couldn't find any articles matching your current filters. Try adjusting your search or categories.
              </p>
              <button
                onClick={clearFilters}
                className="inline-flex items-center justify-center h-11 px-6 rounded-xl bg-orange-500 text-white text-sm font-bold shadow-sm hover:bg-orange-600 transition-colors"
              >
                Clear all filters
              </button>
            </div>
          )}
        </section>

        <BlogStats articleCount={hasFilters ? undefined : totalItems} />

        {/* Newsletter */}
        <section className="relative overflow-hidden rounded-2xl bg-[#042F2E] text-white px-6 py-8 sm:px-10 sm:py-10">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:24px_24px]" aria-hidden="true" />
          <Send
            size={140}
            aria-hidden="true"
            className="hidden lg:block absolute -right-6 top-1/2 -translate-y-1/2 text-white/5 rotate-12"
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-10 items-center">
            <div className="min-w-0">
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                Stay <span className="text-orange-400">Connected</span>
              </h2>
              <p className="text-teal-100/90 text-sm sm:text-base leading-relaxed mt-2">
                Get inspiring stories and updates from the field, delivered to your inbox.
              </p>
            </div>

            <div className="min-w-0">
              <NewsletterForm variant="inline" />
              <p className="text-xs text-teal-100/60 mt-2.5">We respect your privacy. Unsubscribe anytime.</p>
            </div>
          </div>
        </section>

        {/* Footer link out */}
        {showFeatured && (
          <div className="text-center">
            <Link
              to={user ? "/myblogs" : "/login"}
              className="inline-flex items-center gap-2 text-sm font-bold text-[#042F2E] hover:text-orange-600 transition-colors"
            >
              Manage your published stories
              <ArrowRight size={16} className="flex-shrink-0" />
            </Link>
          </div>
        )}
      </div>
    </main>
  );
};

export default Blogs;
