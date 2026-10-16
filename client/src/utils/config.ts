/**
 * Centralized API configuration.
 *
 * In development Vite serves at localhost and the API runs at localhost:5000.
 * A production build with no VITE_API_URL calls the API on its own origin —
 * the Docker image, where the server also serves this bundle. For a split
 * deploy, set VITE_API_URL to the API origin (e.g. "https://api.ashamei.in").
 * Vite inlines these values at build time so they end up as string literals in
 * the bundle.
 */

/** The server origin — no trailing slash. Empty means same origin. */
export const API_URL: string =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  (import.meta.env.DEV ? 'http://localhost:5000' : '');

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
