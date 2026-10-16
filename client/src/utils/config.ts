/**
 * Centralized API configuration.
 *
 * Set VITE_API_URL=/ to use same-origin requests. In development the Vite
 * proxy forwards these to DEV_API_TARGET; Docker nginx does this in production.
 * An explicit external VITE_API_URL can be used with an API origin whose CORS
 * and cookie settings permit it. Vite inlines this value at build time.
 */

/** The server origin — no trailing slash. */
const configuredApiUrl = import.meta.env.VITE_API_URL as string | undefined;
export const API_URL: string = configuredApiUrl === undefined
  ? (import.meta.env.DEV ? 'http://localhost:5000' : '')
  : configuredApiUrl.trim().replace(/\/+$/, '');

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
