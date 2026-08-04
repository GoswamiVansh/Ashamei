import type { CSSProperties } from "react";
import type { BlogPost } from "./types";
import { CATEGORIES } from "./constants";
import resolveMediaUrl from "../../utils/mediaUrl";

export const FALLBACK_POST_IMAGE =
  "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=800&q=80";

export const formatBlogDate = (dateString?: string): string => {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
};

export const stripHtml = (html?: string): string => (html || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

export const getReadTime = (post: BlogPost): string => {
  if (post.readTime) return post.readTime.split(" ")[0];
  const words = stripHtml(post.content).split(" ").filter(Boolean).length;
  return String(Math.max(1, Math.ceil(words / 200)));
};

export const getExcerpt = (post: BlogPost, length = 160): string => {
  if (post.excerpt) return post.excerpt;
  const text = stripHtml(post.content);
  return text.length > length ? `${text.slice(0, length).trimEnd()}...` : text;
};

export const getAuthorName = (post: BlogPost): string => post.author?.fullname || "Ashamei Foundation";

export const getPostImage = (post: BlogPost): string => {
  const raw =
    typeof post.featuredImage === "string"
      ? post.featuredImage
      : post.featuredImage?.url || (post as unknown as { image?: string }).image;
  return resolveMediaUrl(raw, FALLBACK_POST_IMAGE);
};

/** Tint a category chip with the colour defined for it in constants. */
export const getCategoryStyle = (categoryName?: string): CSSProperties => {
  const match = CATEGORIES.find((c) => c.name === categoryName);
  const color = match?.color || "#6B7280";
  return { backgroundColor: `${color}14`, color, borderColor: `${color}33` };
};

const AVATAR_COLORS = [
  "bg-red-500", "bg-orange-500", "bg-amber-500", "bg-yellow-500",
  "bg-lime-500", "bg-green-500", "bg-emerald-500", "bg-teal-500",
  "bg-cyan-500", "bg-sky-500", "bg-blue-500", "bg-indigo-500",
  "bg-violet-500", "bg-purple-500", "bg-fuchsia-500", "bg-pink-500", "bg-rose-500",
];

export const getAvatarColor = (name: string): string => {
  if (!name) return AVATAR_COLORS[0];
  const sum = name.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
};
