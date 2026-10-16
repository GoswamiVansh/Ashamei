import { getAvatarColor } from './blogHelpers';
import { apiFetch } from '../../utils/apiFetch';
import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { MessageCircle, Loader2 } from "lucide-react";
import { useUser } from "../../context/userContext";
import { API_BASE } from "../../utils/config";
import ResponsiveImage from '../ResponsiveImage';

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
  const [submitStatus, setSubmitStatus] = useState<{ error: boolean; message: string } | null>(null);
  const submitting = useRef(false);
  const { user } = useUser();

  const observerTarget = useRef<HTMLDivElement>(null);

  const fetchComments = async (isLoadMore = false) => {
    if (isLoadMore) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    try {
      const url = new URL(`${API_BASE}/blogs/${blogId}/comments`, window.location.origin);
      if (cursor && isLoadMore) {
        url.searchParams.append("cursor", cursor);
      }
      
      const res = await apiFetch(url.toString());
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
    if (!commentText.trim() || submitting.current) return;

    submitting.current = true;
    setIsSubmitting(true);
    setSubmitStatus(null);
    try {
      const res = await apiFetch(`${API_BASE}/blogs/${blogId}/comment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ text: commentText }),
      });
      
      const data = await res.json();
      if (res.ok && data.success && data.data) {
        setComments(prev => [data.data, ...prev]);
        setCommentText("");
        setSubmitStatus({ error: false, message: 'Your comment has been posted.' });
      } else {
        setSubmitStatus({ error: true, message: data.message || 'Your comment could not be posted. Please try again.' });
      }
    } catch (error) {
      setSubmitStatus({ error: true, message: 'Your comment could not be posted. Please check your connection and try again.' });
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <section aria-labelledby={`comments-heading-${blogId}`} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 sm:p-6 md:p-8">
      <div className="flex items-center gap-2 mb-8">
        <div className="p-2 bg-teal-50 rounded-lg">
          <MessageCircle size={20} className="text-teal-600" />
        </div>
        <h2 id={`comments-heading-${blogId}`} className="text-xl font-bold text-gray-900">Comments</h2>
        <span className="ml-2 bg-gray-100 text-gray-600 text-sm font-semibold px-2 py-0.5 rounded-full">
          {comments.length}
        </span>
      </div>

      {user ? (
        <form onSubmit={handleSubmit} aria-busy={isSubmitting} className="mb-10">
          <div className="flex gap-4">
            <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-lg flex-shrink-0 bg-[#042F2E] overflow-hidden">
              {user.picture ? (
                <ResponsiveImage src={user.picture} alt={user.fullname} width={40} height={40} sizes="40px" className="w-full h-full object-cover" />
              ) : (
                user.fullname.charAt(0).toUpperCase()
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="relative">
                <label htmlFor={`comment-input-${blogId}`} className="sr-only">Add a comment</label>
                <textarea
                  id={`comment-input-${blogId}`}
                  name="comment"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add a comment..."
                  rows={3}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-teal-700 focus:border-teal-700 transition-all resize-none font-sans text-base sm:text-sm"
                  disabled={isSubmitting}
                />
                <div className="mt-2 flex justify-end items-center gap-2">
                  <button
                    type="submit"
                    disabled={!commentText.trim() || isSubmitting}
                    className="min-h-11 px-4 py-2 bg-orange-400 hover:bg-orange-300 text-[#042F2E] text-sm font-bold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={16} className="animate-spin" aria-hidden="true" />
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
          {submitStatus && <p role={submitStatus.error ? 'alert' : 'status'} className={`mt-3 text-sm ${submitStatus.error ? 'text-red-700' : 'text-teal-800'}`}>{submitStatus.message}</p>}
        </form>
      ) : (
        <div className="mb-10 p-4 bg-gray-50 rounded-xl border border-gray-100 text-center">
          <p className="text-gray-500 text-sm">
            <Link to="/login" className="text-teal-800 font-bold underline underline-offset-4">Sign in</Link> to join the conversation.
          </p>
        </div>
      )}

      {loading && comments.length === 0 ? (
        <div role="status" className="flex flex-col items-center justify-center py-12 text-gray-600">
          <Loader2 size={32} className="animate-spin mb-4" />
          <p>Loading comments...</p>
        </div>
      ) : comments.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-gray-100 rounded-xl bg-gray-50/50">
          <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <MessageCircle size={24} className="text-gray-600" />
          </div>
          <p className="text-gray-500 font-medium">No comments yet</p>
          <p className="text-gray-600 text-sm mt-1">Be the first to share your thoughts!</p>
        </div>
      ) : (
        <div className="space-y-6">
          {comments.map((comment) => (
            <div key={comment._id} className="flex gap-4 group">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 overflow-hidden ${getAvatarColor(comment.user?.fullname || "Unknown")}`}
              >
                {comment.user?.picture ? (
                  <ResponsiveImage src={comment.user.picture} alt={comment.user.fullname} width={40} height={40} sizes="40px" className="w-full h-full object-cover" />
                ) : (
                  (comment.user?.fullname || "Unknown").charAt(0).toUpperCase()
                )}
              </div>

              <div className="min-w-0 flex-1 bg-gray-50 rounded-2xl rounded-tl-none p-4 border border-gray-100/50 group-hover:bg-white group-hover:shadow-sm group-hover:border-gray-200 transition-all duration-300">
                <div className="flex flex-wrap gap-1 items-baseline justify-between mb-2">
                  <h3 className="break-words font-bold text-gray-900 text-sm">
                    {comment.user?.fullname || "Unknown"}
                  </h3>
                  <span className="text-xs text-gray-500">
                    {new Date(comment.createdAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
                <p className="break-words text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">
                  {comment.text}
                </p>
              </div>
            </div>
          ))}

          {hasMore && (
            <div ref={observerTarget} className="py-4 flex justify-center">
              {loadingMore ? (
                <Loader2 size={24} className="animate-spin text-gray-600" />
              ) : (
                <div className="h-8" /> 
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default BlogComments;
