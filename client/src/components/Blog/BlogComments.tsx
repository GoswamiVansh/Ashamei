import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { MessageCircle, Loader2 } from "lucide-react";
import { useUser } from "../../context/userContext";
import { API_BASE } from "../../utils/config";

interface Comment {
  _id: string;
  user: {
    _id: string;
    fullname: string;
    picture?: string;
  };
  text: string;
  createdAt: string;
}

interface BlogCommentsProps {
  blogId: string;
}

const getAvatarColor = (name: string) => {
  const colors = [
    "bg-red-500", "bg-orange-500", "bg-amber-500", "bg-yellow-500", 
    "bg-lime-500", "bg-green-500", "bg-emerald-500", "bg-teal-500", 
    "bg-cyan-500", "bg-sky-500", "bg-blue-500", "bg-indigo-500", 
    "bg-violet-500", "bg-purple-500", "bg-fuchsia-500", "bg-pink-500", "bg-rose-500"
  ];
  if (!name) return colors[0];
  const charCodeSum = name.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return colors[charCodeSum % colors.length];
};

// ...

const BlogComments = ({ blogId }: BlogCommentsProps) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [cursor, setCursor] = useState<string | null>(null);
  
  // Commenting state
  const [commentText, setCommentText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user } = useUser();

  const observerTarget = useRef<HTMLDivElement>(null);

  const fetchComments = async (isLoadMore = false) => {
    if (isLoadMore) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    try {
      const url = new URL(`${API_BASE}/blogs/${blogId}/comments`);
      if (cursor && isLoadMore) {
        url.searchParams.append("cursor", cursor);
      }
      
      const res = await fetch(url.toString());
      const data = await res.json();
      
      if (Array.isArray(data)) {
        if (isLoadMore) {
          setComments(prev => [...prev, ...data]);
        } else {
          setComments(data);
        }
        
        if (data.length < 10) {
          setHasMore(false);
        }
        
        if (data.length > 0) {
          setCursor(data[data.length - 1]._id);
        }
      }
    } catch (error) {
      console.error("Failed to load comments", error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchComments();
  }, [blogId]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading && !loadingMore && comments.length > 0) {
          fetchComments(true);
        }
      },
      { threshold: 1.0 }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => observer.disconnect();
  }, [hasMore, loading, loadingMore, comments.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/blogs/${blogId}/comment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ text: commentText }),
      });
      
      const data = await res.json();
      if (data.success && data.data) {
        setComments(prev => [data.data, ...prev]);
        setCommentText("");
      }
    } catch (error) {
      console.error("Failed to submit comment", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 md:p-8">
      <div className="flex items-center gap-2 mb-8">
        <div className="p-2 bg-teal-50 rounded-lg">
          <MessageCircle size={20} className="text-teal-600" />
        </div>
        <h3 className="text-xl font-bold text-gray-900">Comments</h3>
        <span className="ml-2 bg-gray-100 text-gray-600 text-sm font-semibold px-2 py-0.5 rounded-full">
          {comments.length}
        </span>
      </div>

      {user ? (
        <form onSubmit={handleSubmit} className="mb-10">
          <div className="flex gap-4">
            <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-lg flex-shrink-0 bg-[#042F2E] overflow-hidden">
              {user.picture ? (
                <img src={user.picture} alt={user.fullname} className="w-full h-full object-cover" />
              ) : (
                user.fullname.charAt(0).toUpperCase()
              )}
            </div>
            <div className="flex-1">
              <div className="relative">
                <textarea
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add a comment..."
                  rows={3}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all resize-none font-sans text-sm"
                  disabled={isSubmitting}
                />
                <div className="absolute bottom-3 right-3 flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={!commentText.trim() || isSubmitting}
                    className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Posting
                      </>
                    ) : (
                      "Post Comment"
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div className="mb-10 p-4 bg-gray-50 rounded-xl border border-gray-100 text-center">
          <p className="text-gray-500 text-sm">
            <Link to="/login" className="text-teal-600 font-bold hover:underline">Sign in</Link> to join the conversation.
          </p>
        </div>
      )}

      {loading && comments.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-gray-400">
          <Loader2 size={32} className="animate-spin mb-4" />
          <p>Loading comments...</p>
        </div>
      ) : comments.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-gray-100 rounded-xl bg-gray-50/50">
          <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <MessageCircle size={24} className="text-gray-400" />
          </div>
          <p className="text-gray-500 font-medium">No comments yet</p>
          <p className="text-gray-400 text-sm mt-1">Be the first to share your thoughts!</p>
        </div>
      ) : (
        <div className="space-y-6">
          {comments.map((comment) => (
            <div key={comment._id} className="flex gap-4 group">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 overflow-hidden ${getAvatarColor(comment.user?.fullname || "Unknown")}`}
              >
                {comment.user?.picture ? (
                  <img src={comment.user.picture} alt={comment.user.fullname} className="w-full h-full object-cover" />
                ) : (
                  (comment.user?.fullname || "Unknown").charAt(0).toUpperCase()
                )}
              </div>

              <div className="flex-1 bg-gray-50 rounded-2xl rounded-tl-none p-4 border border-gray-100/50 group-hover:bg-white group-hover:shadow-sm group-hover:border-gray-200 transition-all duration-300">
                <div className="flex items-baseline justify-between mb-2">
                  <h4 className="font-bold text-gray-900 text-sm">
                    {comment.user?.fullname || "Unknown"}
                  </h4>
                  <span className="text-xs text-gray-500">
                    {new Date(comment.createdAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
                <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">
                  {comment.text}
                </p>
              </div>
            </div>
          ))}

          {hasMore && (
            <div ref={observerTarget} className="py-4 flex justify-center">
              {loadingMore ? (
                <Loader2 size={24} className="animate-spin text-gray-400" />
              ) : (
                <div className="h-8" /> 
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default BlogComments;
