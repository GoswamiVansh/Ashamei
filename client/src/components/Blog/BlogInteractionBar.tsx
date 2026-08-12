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
  const [isLiked, setIsLiked] = useState(post.likes?.includes(user?._id || '') || post.isLiked || false);

  const handleLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!user) {
      toast.error("Please login to like this post");
      return;
    }

    // Optimistic update
    setIsLiked(!isLiked);
    setLikeCount(prev => isLiked ? prev - 1 : prev + 1);

    try {
      const res = await fetch(`${API_BASE}/blogs/${post._id}/like`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setIsLiked(data.isLiked);
        setLikeCount(data.totalLikes);
      } else {
        // Revert
        setIsLiked(!isLiked);
        setLikeCount(prev => isLiked ? prev - 1 : prev + 1);
        toast.error("Failed to like post");
      }
    } catch (error) {
      setIsLiked(!isLiked);
      setLikeCount(prev => isLiked ? prev - 1 : prev + 1);
      toast.error("Failed to like post");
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
          onClick={handleLike}
          className={`flex items-center gap-1.5 text-sm font-medium transition-colors ${isLiked ? 'text-red-500' : 'text-gray-400 hover:text-red-500'}`}
        >
          <Heart size={16} className={isLiked ? "fill-current" : ""} />
          <span>{likeCount}</span>
        </button>
        {showCommentButton && (
          <button
            onClick={handleCommentClick}
            className="flex items-center gap-1.5 text-sm font-medium text-gray-400 hover:text-teal-600 transition-colors"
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
