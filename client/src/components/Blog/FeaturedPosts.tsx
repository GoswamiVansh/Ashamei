import { useState, useEffect } from "react";
import BlogCard from "./BlogCard";
import type { BlogPost } from "./types";
import { Link } from "react-router-dom";
import { ChevronRight, List, Grid } from "lucide-react";
import getStatusColor from "../../utils/getStatusColor";

interface FeaturedPostsProps {
  layout?: "grid" | "list";
}

const FeaturedPosts = ({ layout = "grid" }: FeaturedPostsProps) => {
  const [featuredPosts, setFeaturedPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/blogs?featured=true&limit=3");
        const data = await res.json();
        if (data.success && data.data) {
          setFeaturedPosts(data.data);
        } else {
          setFeaturedPosts(data.data || []);
        }
      } catch (err) {
        console.error("Failed to fetch featured posts", err);
      } finally {
        setLoading(false);
      }
    };
    fetchFeatured();
  }, []);

  const [viewMode, setViewMode] = useState<"grid" | "list">(layout);

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-gray-100 rounded-2xl h-96 w-full" />
        ))}
      </div>
    );
  }

  if (featuredPosts.length === 0) {
    return null;
  }

  return (
    <div className="mb-16">
      <div className="flex items-center justify-between mb-8">
        <div>
          <span className="text-orange-600 font-bold text-xs uppercase tracking-widest flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-orange-600 animate-pulse" />
            Editor's Choice
          </span>
          <h2 className="text-3xl font-black text-[#042F2E]">Featured Insights</h2>
        </div>

        <div className="hidden sm:flex items-center gap-2 bg-gray-100/50 p-1 rounded-lg border border-gray-200">
          <button
            onClick={() => setViewMode("grid")}
            className={`p-2 rounded-md transition-all ${
              viewMode === "grid"
                ? "bg-white text-orange-600 shadow-sm border border-gray-200"
                : "text-gray-400 hover:text-gray-600"
            }`}
          >
            <Grid size={18} />
          </button>
          <button
            onClick={() => setViewMode("list")}
            className={`p-2 rounded-md transition-all ${
              viewMode === "list"
                ? "bg-white text-orange-600 shadow-sm border border-gray-200"
                : "text-gray-400 hover:text-gray-600"
            }`}
          >
            <List size={18} />
          </button>
        </div>
      </div>

      {viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {featuredPosts.map((post) => (
            <BlogCard key={post._id} post={post} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {featuredPosts.map((post) => (
            <Link
              key={post._id}
              to={`/blogs/${post.slug || post._id}`}
              className="group flex flex-col md:flex-row bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:border-orange-200/50 overflow-hidden transition-all duration-300"
            >
              <div className="md:w-2/5 aspect-video md:aspect-auto relative overflow-hidden bg-gray-100">
                <img
                  src={typeof post.featuredImage === 'string' ? post.featuredImage : post.featuredImage?.url || (post as any).image}
                  alt={post.title}
                  className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=800&q=80";
                  }}
                />
                <div className="absolute top-4 left-4">
                  <span className="px-3 py-1 rounded-full text-xs font-bold text-white shadow-sm bg-black/40 backdrop-blur-md border border-white/20">
                    {post.impactPillar || (post as any).esgPillar || 'Social'}
                  </span>
                </div>
              </div>

              <div className="md:w-3/5 p-6 lg:p-8 flex flex-col justify-center">
                <div className="flex items-center gap-3 text-xs font-medium text-gray-500 mb-3">
                  <span>
                    {new Date(post.createdAt || post.updatedAt).toLocaleDateString("en-US", {
                      year: "numeric", month: "short", day: "numeric",
                    })}
                  </span>
                  <span className="w-1 h-1 rounded-full bg-gray-300" />
                  <span className="text-orange-600 font-bold">{post.category}</span>
                </div>

                <h3 className="text-xl lg:text-2xl font-bold text-[#042F2E] mb-3 group-hover:text-orange-600 transition-colors leading-tight">
                  {post.title}
                </h3>
                
                <p className="text-gray-600 mb-4 line-clamp-2 leading-relaxed">
                  {post.excerpt || (post.content ? post.content.replace(/<[^>]*>/g, "").slice(0, 150) + "..." : "")}
                </p>

                <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 rounded-full overflow-hidden bg-orange-100 flex items-center justify-center text-orange-600 font-bold text-sm flex-shrink-0">
                    {post.author?.picture ? (
                      <img src={post.author.picture} alt={post.author.fullname} className="w-full h-full object-cover" />
                    ) : (
                      (post.author?.fullname || "A")[0]
                    )}
                  </div>
                  <div className="flex flex-col">
                    <div className="text-sm font-bold text-gray-900">{post.author?.fullname || "Ashamei Foundation"}</div>
                    <div className="text-xs text-gray-500">
                      {new Date(post.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default FeaturedPosts;
