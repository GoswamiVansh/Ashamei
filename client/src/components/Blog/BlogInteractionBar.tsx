import { apiFetch } from '../../utils/apiFetch';
import { useState, useEffect } from "react";
import { Heart, MessageCircle } from "lucide-react";
import type { BlogPost } from "./types";
import { toast } from "react-hot-toast";

import { useUser } from "../../context/userContext";
import { API_BASE } from "../../utils/config";

interface BlogInteractionBarProps {
  post: BlogPost;
  compact?: boolean;
  showCommentButton?: boolean;
}

const BlogInteractionBar = ({
  post,
  showCommentButton = true,
}: BlogInteractionBarProps) => {
  const { user } = useUser();
  const [likeCount, setLikeCount] = useState(post.totalLikes || 0);
  const [saving, setSaving] = useState(false);
  const [isLiked, setIsLiked] = useState(post.likes?.includes(user?._id || '') || post.isLiked || false);

  const handleLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (saving) return;
    
    if (!user) {
      toast.error("Please login to like this post");
      return;
    }

    setSaving(true);

    try {
      const res = await apiFetch(`${API_BASE}/blogs/${post._id}/like`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setIsLiked(data.isLiked);
        setLikeCount(data.totalLikes);
      } else {
        toast.error("Failed to like post");
      }
    } catch (error) {
      toast.error("Failed to like post");
    } finally {
      setSaving(false);
    }
  };

  const handleCommentClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Dispatch event to show comments section on detail page
    window.dispatchEvent(
      new CustomEvent("blog-comment-toggle", { detail: post._id })
    );
  };

  return (
    <div className="blog-interaction-container relative">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={handleLike}
          disabled={saving}
          aria-label={isLiked ? 'Unlike story' : 'Like story'}
          aria-pressed={isLiked}
          className={`flex min-h-11 min-w-11 items-center justify-center gap-1.5 text-sm font-medium transition-colors ${isLiked ? 'text-red-700' : 'text-gray-600 hover:text-red-700'}`}
        >
          <Heart size={16} className={isLiked ? "fill-current" : ""} />
          <span>{likeCount}</span>
        </button>
        {showCommentButton && (
          <button
            type="button"
            aria-label={`Show comments (${post.comments ? post.comments.length : post.totalComments || 0})`}
            onClick={handleCommentClick}
            className="flex min-h-11 min-w-11 items-center justify-center gap-1.5 text-sm font-medium text-gray-600 hover:text-teal-800 transition-colors"
          >
            <MessageCircle size={16} />
            <span>
              {post.comments ? post.comments.length : post.totalComments || 0}
            </span>
          </button>
        )}
      </div>
    </div>
  );
};

export default BlogInteractionBar;
