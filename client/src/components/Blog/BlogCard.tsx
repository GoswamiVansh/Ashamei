import { useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Clock, Edit, Trash2, ArrowUpRight } from "lucide-react";
import type { BlogPost } from "./types";
import BlogInteractionBar from "./BlogInteractionBar";
import getStatusColor from "../../utils/getStatusColor";

interface BlogCardProps {
  post: BlogPost;
  isAdmin?: boolean;
  onEdit?: (post: BlogPost) => void;
  onDelete?: (id: string) => void;
}

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const calculateReadTime = (content: string): string => {
  if (!content) return "5";
  const wordCount = content.replace(/<[^>]*>/g, "").split(/\s+/).length;
  const readTime = Math.ceil(wordCount / 200);
  return readTime.toString();
};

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

const BlogCard = ({ post, isAdmin, onEdit, onDelete }: BlogCardProps) => {
  const readTime = post.readTime ? post.readTime.split(" ")[0] : calculateReadTime(post.content);
  const formattedDate = formatDate(post.createdAt || new Date().toISOString());

  const authorName = post.author?.fullname || "Ashamei Foundation";

  const description = post.excerpt || (post.content ? post.content.replace(/<[^>]*>/g, "").slice(0, 120) + "..." : "");
  
  const imageUrl = typeof post.featuredImage === 'string' 
    ? post.featuredImage 
    : post.featuredImage?.url || (post as any).image || '/placeholder.jpg';

  return (
    <div className="group relative flex flex-col h-full bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 font-sans">
      <Link
        to={`/blogs/${post.slug || post._id}`}
        className="relative block aspect-[16/10] overflow-hidden rounded-t-2xl"
      >
        <img
          src={imageUrl.startsWith('http') ? imageUrl : `http://localhost:5000${imageUrl}`}
          alt={post.title}
          className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700 ease-out"
          onError={(e) => {
            (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=800&q=80";
          }}
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        <div className="absolute top-4 left-4 flex flex-wrap gap-2 z-10">
          <span className="px-3 py-1 rounded-full text-xs font-bold text-white shadow-sm bg-black/40 backdrop-blur-md border border-white/20">
            {post.impactPillar || (post as any).esgPillar || 'Social'}
          </span>
          {post.category && (
            <span className="px-3 py-1 rounded-full text-xs font-bold text-white shadow-sm bg-orange-500/90 backdrop-blur-md border border-white/20">
              {post.category}
            </span>
          )}
        </div>

        {isAdmin && post.status && (
          <div
            className={`absolute bottom-4 right-4 px-3 py-1 rounded-full text-xs font-bold uppercase text-white shadow-sm backdrop-blur-md z-20 ${getStatusColor(post.status)}`}
          >
            {post.status}
          </div>
        )}

        {!isAdmin && (
          <div
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (navigator.share) {
                navigator.share({
                  title: post.title,
                  url: `${window.location.origin}/blogs/${post.slug}`,
                });
              }
            }}
            className="absolute top-4 right-4 opacity-0 translate-x-4 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300 z-10"
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-black/50 backdrop-blur-md text-white border border-white/20 shadow-lg hover:bg-orange-500 hover:border-orange-500 transition-colors">
              <ArrowUpRight size={16} />
            </span>
          </div>
        )}
      </Link>

      <div className="flex flex-col flex-1 p-4 sm:px-5 lg:px-6 py-4">
        <div className="flex items-center gap-2 sm:gap-3 text-[10px] sm:text-xs font-medium text-gray-500 mb-2 sm:mb-3">
          <div className="flex items-center gap-1">
            <Calendar size={12} className="text-gray-400 sm:w-3.5 sm:h-3.5" />
            <span>{formattedDate}</span>
          </div>
          <span className="w-1 h-1 rounded-full bg-gray-300" />
          <div className="flex items-center gap-1">
            <Clock size={12} className="text-gray-400 sm:w-3.5 sm:h-3.5" />
            <span>{readTime} min read</span>
          </div>
        </div>

        <h3 className="text-base sm:text-lg font-bold text-[#042F2E] mb-2 line-clamp-2 leading-tight group-hover:text-orange-600 transition-colors">
          <Link to={`/blogs/${post.slug || post._id}`}>
            {post.title}
            <span className="absolute inset-0" />
          </Link>
        </h3>

        <p className="text-gray-600 mb-2 text-xs sm:text-sm line-clamp-2 sm:line-clamp-3 leading-relaxed flex-1">
          {description}
        </p>

        <div className="mt-auto border-t border-gray-100 pt-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-2 relative z-10">
              <div
                className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full overflow-hidden flex-shrink-0 flex items-center justify-center text-xs font-bold text-white shadow-sm ${getAvatarColor(authorName)}`}
              >
                {post.author?.picture ? (
                  <img src={post.author.picture} alt={authorName} className="w-full h-full object-cover" />
                ) : (
                  <span>{authorName[0].toUpperCase()}</span>
                )}
              </div>
              <div className="flex flex-col">
                <span className="text-xs sm:text-sm font-bold text-gray-900 leading-none">
                  {authorName}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 relative z-20">
              <BlogInteractionBar post={post} />
            </div>
          </div>
        </div>

        {isAdmin && (
          <div className="flex items-center justify-end gap-2 mt-4 pt-4 border-t border-gray-100 relative z-20">
            {onEdit && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onEdit(post);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-white hover:text-orange-600 border border-gray-200 hover:border-orange-500/20 rounded-lg transition-all"
              >
                <Edit size={14} />
                Edit
              </button>
            )}
            {onDelete && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onDelete(post._id);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 border border-red-100 rounded-lg transition-all"
              >
                <Trash2 size={14} />
                Delete
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default BlogCard;
