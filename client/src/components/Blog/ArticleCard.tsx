import { Link } from "react-router-dom";
import { Clock } from "lucide-react";
import type { BlogPost } from "./types";
import { getCategoryStyle, formatBlogDate, getReadTime, getExcerpt, getPostImage, getAuthorName, getAvatarColor, FALLBACK_POST_IMAGE } from "./blogHelpers";
import ResponsiveImage from '../ResponsiveImage';

interface ArticleCardProps {
  post: BlogPost;
  /** Show the byline block; when false only the date is rendered. */
  showAuthor?: boolean;
  /**
   * "large" is the wider 3-up card used by the Trending rail — bigger title
   * plus a two-line extract from the article body.
   */
  size?: "default" | "large";
}

const ArticleCard = ({ post, showAuthor = true, size = "default" }: ArticleCardProps) => {
  const authorName = getAuthorName(post);
  const categoryStyle = getCategoryStyle(post.category);
  const isLarge = size === "large";

  return (
    <article className="group relative flex flex-col h-full bg-white rounded-2xl border border-gray-200/80 shadow-sm hover:shadow-xl hover:border-orange-200 hover:-translate-y-1 transition-all duration-300">
      <div className="relative aspect-[16/10] overflow-hidden rounded-t-2xl bg-gray-100">
        <ResponsiveImage
          src={getPostImage(post)}
          alt={post.title}
          loading="lazy"
          sizes={isLarge ? '(min-width: 1024px) 400px, (min-width: 640px) 45vw, 90vw' : '(min-width: 1280px) 290px, (min-width: 640px) 45vw, 90vw'}
          width={800}
          height={500}
          className="absolute inset-0 w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700 ease-out"
          onError={(e) => {
            e.currentTarget.src = FALLBACK_POST_IMAGE;
          }}
        />
      </div>

      <div className={`flex flex-col flex-1 ${isLarge ? "p-5" : "p-4"}`}>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span
            className={`rounded-md font-bold border truncate ${isLarge ? "px-3 py-1 text-xs" : "px-2.5 py-1 text-[11px]"}`}
            style={categoryStyle}
          >
            {post.category || "General"}
          </span>
          <span className={`inline-flex items-center gap-1 font-medium text-gray-600 flex-shrink-0 ${isLarge ? "text-xs" : "text-[11px]"}`}>
            <Clock size={isLarge ? 13 : 12} className="flex-shrink-0" />
            {getReadTime(post)} min read
          </span>
        </div>

        {/* min-h is 2 x line-height in em, so one- and two-line titles reserve
            the same box and card heights stay identical across rows. */}
        <h3
          className={`font-bold text-[#042F2E] leading-snug line-clamp-2 min-h-[2.75em] group-hover:text-orange-700 transition-colors ${
            isLarge ? "text-lg" : "text-sm"
          }`}
        >
          <Link to={`/blogs/${post.slug || post._id}`}>
            {post.title}
            <span className="absolute inset-0" />
          </Link>
        </h3>

        {isLarge && (
          <p className="text-sm text-gray-600 leading-relaxed line-clamp-2 min-h-[3.25em] mt-2">
            {getExcerpt(post, 140)}
          </p>
        )}

        <div className={`mt-auto ${isLarge ? "pt-4 border-t border-gray-100" : "pt-3"}`}>
          {showAuthor ? (
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`rounded-full overflow-hidden flex-shrink-0 flex items-center justify-center font-bold text-white ${
                  isLarge ? "w-8 h-8 text-xs" : "w-6 h-6 text-[10px]"
                } ${getAvatarColor(authorName)}`}
              >
                {post.author?.picture ? (
                  <ResponsiveImage src={post.author.picture} alt={authorName} width={32} height={32} sizes="32px" className="w-full h-full object-cover" />
                ) : (
                  authorName[0].toUpperCase()
                )}
              </span>
              <span className="min-w-0">
                <span className={`block font-bold text-gray-800 truncate leading-tight ${isLarge ? "text-sm" : "text-xs"}`}>
                  {authorName}
                </span>
                <span className={`block text-gray-600 leading-tight mt-0.5 ${isLarge ? "text-xs" : "text-[11px]"}`}>
                  {formatBlogDate(post.createdAt)}
                </span>
              </span>
            </div>
          ) : (
            <span className="text-[11px] font-medium text-gray-600">{formatBlogDate(post.createdAt)}</span>
          )}
        </div>
      </div>
    </article>
  );
};

export default ArticleCard;
