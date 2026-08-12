/**
 * Centralized API configuration.
 *
 * In development Vite serves at localhost and the API runs at localhost:5000.
 * In production, set VITE_API_URL in the Vercel / Netlify dashboard to your
 * deployed API origin (e.g. "https://api.ashamei.in"). Vite inlines these
 * values at build time so they end up as string literals in the bundle.
 */

/** The server origin — no trailing slash. */
export const API_URL: string =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:5000';

/** The base path for all REST endpoints. */
export const API_BASE: string = `${API_URL}/api`;

/**
 * Build an absolute URL for uploaded media.
 * Server-stored paths look like `/uploads/file.jpg`, external assets are
 * already absolute URLs.
 */
export const resolveMediaUrl = (url?: string | null, fallback = ''): string => {
  const value = (url || '').trim();
  if (!value) return fallback;
  if (/^(https?:|data:|blob:)/i.test(value)) return value;
  if (value.startsWith('/uploads')) return `${API_URL}${value}`;
  return value;
};
