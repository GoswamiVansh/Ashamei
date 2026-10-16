import rateLimit from 'express-rate-limit';
import type { Request, Response, NextFunction } from 'express';

// A custom header forces browsers to preflight cross-origin writes. Combined
// with the origin allowlist this also protects multipart and cookie sessions.
export const csrfProtection = (req: Request, res: Response, next: NextFunction) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.get('X-Requested-With') !== 'XMLHttpRequest') {
    return res.status(403).json({ success: false, message: 'Request verification failed' });
  }
  return next();
};

/** Generic ceiling for the whole API — blunt protection against scraping and floods. */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});

/** Login/signup/refresh are credential oracles — keep these tight. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { success: false, message: 'Too many authentication attempts. Try again in 15 minutes.' },
});

// Anonymous page loads try session refresh too; they must not exhaust login's
// failed-password budget for everyone sharing an address.
export const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 120, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { success: false, message: 'Too many session requests. Please try again later.' },
});

// Recovery emails count even when successful so this endpoint cannot be used
// as an email flooder. Keep recovery separate from the normal login budget.
export const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { success: false, message: 'Too many password reset requests. Try again in 15 minutes.' },
});
export const resetPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 15, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { success: false, message: 'Too many password reset attempts. Try again in 15 minutes.' },
});

/** Public write endpoints (contact, donate, volunteer, newsletter, comments). */
export const writeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many submissions from this address. Please try again later.' },
});

/**
 * Mongo treats keys beginning with `$` as operators and keys containing `.` as
 * paths, so `{"email": {"$ne": null}}` posted to /login would match any user.
 * Strip both from anything that reaches a query builder.
 */
const scrub = (value: unknown, depth = 0): unknown => {
  if (depth > 8 || value === null || typeof value !== 'object') return value;

  if (Array.isArray(value)) return value.map((entry) => scrub(entry, depth + 1));

  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (key.startsWith('$') || key.includes('.') || ['__proto__', 'constructor', 'prototype'].includes(key)) continue;
    out[key] = scrub(val, depth + 1);
  }
  return out;
};

export const sanitizeRequest = (req: Request, _res: Response, next: NextFunction) => {
  if (req.body && typeof req.body === 'object') {
    req.body = scrub(req.body) as Record<string, unknown>;
  }
  if (req.params && typeof req.params === 'object') {
    req.params = scrub(req.params) as typeof req.params;
  }
  // req.query has only a getter on some Express versions — mutate in place.
  if (req.query && typeof req.query === 'object') {
    for (const key of Object.keys(req.query)) {
      if (key.startsWith('$') || key.includes('.')) {
        delete (req.query as Record<string, unknown>)[key];
      }
    }
  }
  next();
};

/**
 * A user-supplied search string goes straight into `new RegExp(...)`. Escape it
 * so `(a+)+$` style input cannot pin the event loop (ReDoS).
 */
export const escapeRegex = (input: string): string =>
  String(input).slice(0, 128).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
