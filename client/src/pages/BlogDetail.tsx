import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Calendar, Clock, Loader2, Tag } from "lucide-react";
import type { BlogPost } from "../components/Blog/types";
import BlogInteractionBar from "../components/Blog/BlogInteractionBar";
import BlogComments from "../components/Blog/BlogComments";
import SubscriptionBox from "../components/Blog/SubscriptionBox";
import BlogCard from "../components/Blog/BlogCard";
import { API_BASE } from "../utils/config";
import resolveMediaUrl from "../utils/mediaUrl";

const BlogDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [relatedPosts, setRelatedPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  useEffect(() => {
    const fetchPost = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE}/blogs/${slug}`);
        const data = await res.json();
        
        if (data && data._id) {
          setPost(data);
          
          // Fetch related posts (by category)
          try {
            const relatedRes = await fetch(
              `${API_BASE}/blogs?category=${encodeURIComponent(data.category)}&limit=4`
            );
            const relatedData = await relatedRes.json();
            if (relatedData.data) {
              setRelatedPosts(relatedData.data.filter((p: BlogPost) => p._id !== data._id).slice(0, 3));
            }
          } catch (e) {
            console.error("Failed to fetch related", e);
          }
        }
      } catch (error) {
        console.error("Failed to fetch blog post:", error);
      } finally {
        setLoading(false);
      }
    };
    if (slug) fetchPost();
  }, [slug]);

  // Handle comment icon click from interaction bar
  useEffect(() => {
    const handleCommentToggle = () => {
      const commentsSection = document.getElementById("comments");
      if (commentsSection) {
        commentsSection.scrollIntoView({ behavior: "smooth" });
      }
    };

    window.addEventListener("blog-comment-toggle", handleCommentToggle as EventListener);
    return () => {
      window.removeEventListener("blog-comment-toggle", handleCommentToggle as EventListener);
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] flex flex-col items-center justify-center font-sans pt-20">
        <Loader2 size={40} className="animate-spin text-orange-500 mb-4" />
        <h2 className="text-xl font-bold text-gray-600">Loading article...</h2>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] flex flex-col items-center justify-center font-sans pt-20 text-center px-4">
        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-6">
          <AlertCircle size={32} className="text-gray-400" />
        </div>
        <h1 className="text-3xl font-black text-gray-900 mb-4">Article Not Found</h1>
        <p className="text-gray-500 mb-8 max-w-md">
          The article you're looking for doesn't exist or has been removed.
        </p>
        <Link
          to="/blogs"
          className="flex items-center gap-2 px-6 py-3 bg-[#042F2E] text-white font-bold rounded-lg hover:bg-[#032322] transition-colors"
        >
          <ArrowLeft size={18} />
          Back to all articles
        </Link>
      </div>
    );
  }

  const imageUrl = typeof post.featuredImage === 'string' 
    ? post.featuredImage 
    : post.featuredImage?.url || (post as any).image || '/placeholder.jpg';

  const fullImageUrl = resolveMediaUrl(imageUrl);

  return (
    <div className="min-h-screen bg-[#F9FAFB] font-sans pt-20 pb-20">
      {/* SEO Meta tags - simplified for React, normally injected into <head> */}
      <title>{post.title} - Ashamei Foundation</title>
      
      <article className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <Link
          to="/blogs"
          className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-orange-600 transition-colors mb-8"
        >
          <ArrowLeft size={16} />
          Back to all articles
        </Link>

        {/* Header Section */}
        <div className="max-w-4xl mx-auto text-center mb-10">
          <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
            <span className="px-3 py-1 rounded-full text-xs font-bold text-orange-600 bg-orange-50 border border-orange-100">
              {post.category}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold text-teal-600 bg-teal-50 border border-teal-100">
              {post.impactPillar || (post as any).esgPillar || 'Social'}
            </span>
          </div>
          
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#042F2E] leading-tight mb-8">
            {post.title}
          </h1>
          
          <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-gray-500 font-medium">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full overflow-hidden bg-orange-100 flex items-center justify-center text-orange-600 font-bold">
                {post.author?.picture ? (
                  <img src={post.author.picture} alt={post.author.fullname} className="w-full h-full object-cover" />
                ) : (
                  (post.author?.fullname || "A")[0]
                )}
              </div>
              <div className="flex flex-col text-left">
                <span className="text-gray-900 font-bold">{post.author?.fullname || "Ashamei Foundation"}</span>
                <span className="text-xs text-gray-500 flex items-center gap-1.5">
                  <Calendar size={14} />
                  {new Date(post.createdAt || (post as any).date).toLocaleDateString("en-US", {
                    year: "numeric", month: "long", day: "numeric",
                  })}
                </span>
              </div>
            </div>
            <span className="w-1.5 h-1.5 rounded-full bg-gray-300" />
            <div className="flex items-center gap-1.5">
              <Clock size={16} />
              <span>{post.readTime?.split(" ")[0] || "5"} min read</span>
            </div>
          </div>
        </div>

        {/* Featured Image */}
        <div className="max-w-5xl mx-auto rounded-3xl overflow-hidden shadow-xl shadow-gray-200/50 mb-12 aspect-[16/9] lg:aspect-[21/9] bg-gray-100">
          <img
            src={fullImageUrl}
            alt={post.title}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=1200&q=80";
            }}
          />
        </div>

        <div className="flex flex-col lg:flex-row gap-12 max-w-6xl mx-auto">
          {/* Main Content */}
          <div className="w-full lg:w-[70%]">
            <div className="bg-white rounded-2xl p-6 sm:p-10 shadow-sm border border-gray-100 mb-8">
              {/* Content rendered from TipTap HTML */}
              <div
                className="prose prose-sm sm:prose lg:prose-lg max-w-none prose-headings:text-[#042F2E] prose-a:text-orange-600 hover:prose-a:text-orange-700 prose-img:rounded-xl"
                dangerouslySetInnerHTML={{ __html: post.content || `<p>${post.excerpt}</p>` }}
              />

              {/* Tags */}
              {post.tags && post.tags.length > 0 && (
                <div className="mt-12 pt-8 border-t border-gray-100">
                  <div className="flex items-center gap-2 mb-4">
                    <Tag size={16} className="text-gray-400" />
                    <h4 className="font-bold text-gray-900 text-sm uppercase tracking-wider">Related Topics</h4>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {post.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-3 py-1 bg-gray-50 border border-gray-200 text-gray-600 text-sm font-medium rounded-lg"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Interaction Bar */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-8">
              <BlogInteractionBar post={post} />
            </div>

            {/* Comments Section */}
            <div id="comments">
              <BlogComments blogId={post._id} />
            </div>
          </div>

          {/* Sidebar */}
          <div className="w-full lg:w-[30%] space-y-8">
            <div className="sticky top-24 space-y-8">
              <SubscriptionBox />

              {/* Related Posts */}
              {relatedPosts.length > 0 && (
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                  <h3 className="text-lg font-black text-[#042F2E] mb-6 border-b border-gray-100 pb-4">
                    Related Insights
                  </h3>
                  <div className="space-y-6">
                    {relatedPosts.map((relatedPost) => (
                      <Link
                        key={relatedPost._id}
                        to={`/blogs/${relatedPost.slug || relatedPost._id}`}
                        className="group flex gap-4 items-start"
                      >
                        <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 bg-gray-100">
                          <img
                            src={typeof relatedPost.featuredImage === 'string' ? relatedPost.featuredImage : relatedPost.featuredImage?.url || (relatedPost as any).image}
                            alt={relatedPost.title}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=100&q=80";
                            }}
                          />
                        </div>
                        <div className="flex-1">
                          <h4 className="text-sm font-bold text-gray-900 group-hover:text-orange-600 transition-colors line-clamp-2 leading-tight mb-2">
                            {relatedPost.title}
                          </h4>
                          <span className="text-xs font-medium text-gray-500">
                            {new Date(relatedPost.createdAt || (relatedPost as any).date).toLocaleDateString()}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </article>
    </div>
  );
};

// Mock AlertCircle since we used it without importing (for missing post state)
const AlertCircle = ({ size, className }: { size: number, className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
);

export default BlogDetail;
