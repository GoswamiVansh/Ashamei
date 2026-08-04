import { Link } from "react-router-dom";
import { ArrowRight, Calendar, Clock } from "lucide-react";
import type { BlogPost } from "./types";
import {
  getCategoryStyle,
  formatBlogDate,
  getReadTime,
  getExcerpt,
  getPostImage,
  getAuthorName,
  getAvatarColor,
  FALLBACK_POST_IMAGE,
} from "./blogHelpers";

interface FeaturedStoryProps {
  post: BlogPost;
}

const FeaturedStory = ({ post }: FeaturedStoryProps) => {
  const authorName = getAuthorName(post);
  const href = `/blogs/${post.slug || post._id}`;

  return (
    <article className="group bg-white rounded-2xl border border-gray-200/80 shadow-sm hover:shadow-xl transition-shadow duration-300 overflow-hidden">
      <div className="flex flex-col md:flex-row">
        <div className="relative overflow-hidden bg-gray-100 aspect-[16/10] md:aspect-auto md:w-[42%] md:flex-shrink-0 md:min-h-[19rem]">
          <img
            src={getPostImage(post)}
            alt={post.title}
            className="absolute inset-0 w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700 ease-out"
            onError={(e) => { (e.target as HTMLImageElement).src = FALLBACK_POST_IMAGE; }}
          />
          <span className="absolute top-4 left-4 px-3 py-1.5 rounded-lg text-[11px] font-extrabold uppercase tracking-widest text-white bg-orange-500 shadow-lg">
            Featured Story
          </span>
        </div>

        <div className="md:w-[58%] min-w-0 p-6 lg:p-8 flex flex-col justify-center">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded-md text-[11px] font-bold border" style={getCategoryStyle(post.category)}>
              {post.category || "General"}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-400">
              <Clock size={13} className="flex-shrink-0" />
              {getReadTime(post)} min read
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl lg:text-3xl font-black text-[#042F2E] leading-tight mt-4 line-clamp-3 group-hover:text-orange-600 transition-colors">
            <Link to={href}>{post.title}</Link>
          </h2>

          <p className="text-gray-600 text-sm sm:text-base leading-relaxed mt-3 line-clamp-3">
            {getExcerpt(post)}
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 mt-6 pt-6 border-t border-gray-100">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-9 h-9 rounded-full overflow-hidden flex-shrink-0 flex items-center justify-center text-xs font-bold text-white ${getAvatarColor(authorName)}`}
              >
                {post.author?.picture ? (
                  <img src={post.author.picture} alt={authorName} className="w-full h-full object-cover" />
                ) : (
                  authorName[0].toUpperCase()
                )}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold text-gray-900 truncate leading-tight">{authorName}</span>
                <span className="block text-xs text-gray-500 leading-tight mt-0.5">Field Director</span>
              </span>
            </div>

            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500">
              <Calendar size={13} className="flex-shrink-0" />
              {formatBlogDate(post.createdAt)}
            </span>

            <Link
              to={href}
              className="ml-auto inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-orange-500 text-white text-sm font-bold shadow-sm hover:bg-orange-600 transition-colors whitespace-nowrap"
            >
              Read Story
              <ArrowRight size={16} className="flex-shrink-0" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
};

export default FeaturedStory;
