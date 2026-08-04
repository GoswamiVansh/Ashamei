export const SERVER_ORIGIN = 'http://localhost:5000';

/**
 * Uploaded assets are stored server-side as `/uploads/<file>` while seeded and
 * admin-pasted assets are absolute URLs. Resolve either into something an
 * <img src> can use.
 */
const resolveMediaUrl = (url?: string | null, fallback = ''): string => {
  const value = (url || '').trim();
  if (!value) return fallback;
  if (/^(https?:|data:|blob:)/i.test(value)) return value;
  if (value.startsWith('/uploads')) return `${SERVER_ORIGIN}${value}`;
  return value;
};

export default resolveMediaUrl;
