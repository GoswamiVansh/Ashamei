import type { CSSProperties } from "react";
import type { BlogPost } from "./types";
import { CATEGORIES } from "./constants";
import resolveMediaUrl from "../../utils/mediaUrl";
import { getFallbackImageSource } from '../ResponsiveImage';

export const FALLBACK_POST_IMAGE = getFallbackImageSource(
  "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=1200&q=80"
);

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

// Category hues remain decorative; their darker text shades pass AA on the tint.
export const CATEGORY_TEXT_COLORS: Record<string, string> = {
  healthcare: '#b91c1c',
  education: '#1d4ed8',
  livelihoods: '#047857',
  csr: '#c2410c',
  sustainability: '#0f766e',
  'field-stories': '#6d28d9',
  research: '#4338ca',
  'case-studies': '#0369a1',
};

/** Tint a category chip with its original hue and accessible foreground. */
export const getCategoryStyle = (categoryName?: string): CSSProperties => {
  const match = CATEGORIES.find((c) => c.name === categoryName);
  const color = match?.color || "#6B7280";
  return { backgroundColor: `${color}14`, color: match ? CATEGORY_TEXT_COLORS[match.id] || '#4b5563' : '#4b5563', borderColor: `${color}33` };
};

const AVATAR_COLORS = [
  "bg-red-700", "bg-orange-700", "bg-amber-700", "bg-yellow-700",
  "bg-lime-700", "bg-green-700", "bg-emerald-700", "bg-teal-700",
  "bg-cyan-700", "bg-sky-700", "bg-blue-700", "bg-indigo-700",
  "bg-violet-700", "bg-purple-700", "bg-fuchsia-700", "bg-pink-700", "bg-rose-700",
];

export const getAvatarColor = (name: string): string => {
  if (!name) return AVATAR_COLORS[0];
  const sum = name.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
};
