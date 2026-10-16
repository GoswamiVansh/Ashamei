import { getAvatarColor } from './blogHelpers';
import { useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Clock, Edit, Trash2, ArrowUpRight } from "lucide-react";
import type { BlogPost } from "./types";
import resolveMediaUrl from "../../utils/mediaUrl";
import BlogInteractionBar from "./BlogInteractionBar";
import getStatusColor from "../../utils/getStatusColor";
import ResponsiveImage from '../ResponsiveImage';
import { FALLBACK_POST_IMAGE } from './blogHelpers';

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


const BlogCard = ({ post, isAdmin, onEdit, onDelete }: BlogCardProps) => {
  const [shareMessage, setShareMessage] = useState('');
  const readTime = post.readTime ? post.readTime.split(" ")[0] : calculateReadTime(post.content);
  const formattedDate = formatDate(post.createdAt || new Date().toISOString());

  const authorName = post.author?.fullname || "Ashamei Foundation";

  const description = post.excerpt || (post.content ? post.content.replace(/<[^>]*>/g, "").slice(0, 120) + "..." : "");
  
  const imageUrl = typeof post.featuredImage === 'string' 
    ? post.featuredImage 
    : post.featuredImage?.url || (post as any).image || FALLBACK_POST_IMAGE;

  const shareStory = async () => {
    const url = `${window.location.origin}/blogs/${post.slug || post._id}`;
    setShareMessage('');
    try {
      if (navigator.share) await navigator.share({ title: post.title, url });
      else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setShareMessage('Story link copied.');
      } else setShareMessage(`Story link: ${url}`);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setShareMessage('Unable to share. Open the story to copy its address.');
    }
  };

  return (
    <div className="group relative flex flex-col h-full bg-white rounded-2xl border border-gray-200/80 shadow-sm hover:shadow-xl hover:border-orange-200 hover:-translate-y-1 transition-all duration-300 font-sans">
      <Link
        to={`/blogs/${post.slug || post._id}`}
        className="relative block aspect-[16/10] overflow-hidden rounded-t-2xl"
      >
        <ResponsiveImage
          src={resolveMediaUrl(imageUrl)}
          alt={post.title}
          loading="lazy"
          sizes="(min-width: 1280px) 390px, (min-width: 640px) 45vw, 90vw"
          width={800}
          height={500}
          className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700 ease-out"
          onError={(e) => {
            e.currentTarget.src = FALLBACK_POST_IMAGE;
          }}
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        <div className="absolute top-4 left-4 flex flex-wrap gap-2 z-10">
          <span className="px-3 py-1 rounded-full text-xs font-bold text-white shadow-sm bg-black/75 backdrop-blur-md border border-white/20">
            {post.impactPillar || (post as any).esgPillar || 'Social'}
          </span>
          {post.category && (
            <span className="px-3 py-1 rounded-full text-xs font-bold text-[#042F2E] shadow-sm bg-orange-400 backdrop-blur-md border border-white/20">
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

      </Link>

      {!isAdmin && <button type="button" onClick={shareStory} aria-label={`Share story: ${post.title}`} className="absolute top-3 right-3 z-20 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-black/75 text-white border border-white/30 shadow-lg hover:bg-[#042F2E] transition-colors"><ArrowUpRight size={18} aria-hidden="true" /></button>}

      <div className="flex flex-col flex-1 p-5">
        <div className="flex items-center gap-2.5 text-xs font-medium text-gray-500 mb-3">
          <span className="flex items-center gap-1.5">
            <Calendar size={13} className="text-gray-600 flex-shrink-0" />
            <span>{formattedDate}</span>
          </span>
          <span className="w-1 h-1 rounded-full bg-gray-300 flex-shrink-0" />
          <span className="flex items-center gap-1.5">
            <Clock size={13} className="text-gray-600 flex-shrink-0" />
            <span>{readTime} min read</span>
          </span>
        </div>

        <h3 className="text-lg font-bold text-[#042F2E] mb-2 line-clamp-2 leading-snug min-h-[3.5rem] group-hover:text-orange-700 transition-colors">
          <Link to={`/blogs/${post.slug || post._id}`}>
            {post.title}
            <span className="absolute inset-0" />
          </Link>
        </h3>

        <p className="text-gray-600 text-sm line-clamp-3 leading-relaxed flex-1">
          {description}
        </p>
        {shareMessage && <p role="status" className="relative z-20 mt-3 break-all text-sm text-gray-700">{shareMessage}</p>}

        <div className="mt-5 pt-4 border-t border-gray-100">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0 relative z-10">
              <div
                className={`w-7 h-7 rounded-full overflow-hidden flex-shrink-0 flex items-center justify-center text-xs font-bold text-white shadow-sm ${getAvatarColor(authorName)}`}
              >
                {post.author?.picture ? (
                  <ResponsiveImage src={post.author.picture} alt={authorName} width={28} height={28} sizes="28px" className="w-full h-full object-cover" />
                ) : (
                  <span>{authorName[0].toUpperCase()}</span>
                )}
              </div>
              <span className="text-sm font-bold text-gray-900 truncate">
                {authorName}
              </span>
            </div>

            <div className="flex items-center flex-shrink-0 relative z-20">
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
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-white hover:text-orange-700 border border-gray-200 hover:border-orange-500/20 rounded-lg transition-all"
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
