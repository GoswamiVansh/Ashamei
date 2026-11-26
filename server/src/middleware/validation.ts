import mongoose from 'mongoose';
import type { Request, Response, NextFunction } from 'express';

/**
 * Rejects malformed route ids before they reach Mongoose.
 *
 * Without this, `findById('not-an-id')` throws a CastError inside the route's
 * own try/catch, which reports the caller's bad input as a 500 server error.
 */
export const validateObjectId =
  (...params: string[]) =>
  (req: Request, res: Response, next: NextFunction) => {
    for (const name of params) {
      const value = req.params[name];
      if (value && !mongoose.Types.ObjectId.isValid(value)) {
        return res.status(400).json({ success: false, message: `Malformed ${name}` });
      }
    }
    next();
  };

/**
 * Deliberately permissive — it rejects obvious nonsense without turning away
 * valid but unusual addresses. Real verification is a confirmation email.
 */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isValidEmail = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= 254 && EMAIL_PATTERN.test(value.trim());

/** Indian Permanent Account Number: five letters, four digits, one letter. */
const PAN_PATTERN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

export const isValidPAN = (value: unknown): value is string =>
  typeof value === 'string' && PAN_PATTERN.test(value.trim().toUpperCase());

/**
 * `sanitizeRequest` strips `$`-prefixed keys, which turns `{"email":{"$ne":null}}`
 * into `{"email":{}}` — still an object, and still a CastError when it reaches a
 * query. Credential fields must be plain strings before anything else happens.
 */
export const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

export const isSafeMediaUrl = (value: string): boolean => {
  if (!value) return true;
  if (/^\/uploads\/[a-zA-Z0-9._-]+$/.test(value)) return true;
  try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; }
};

/** Shared with the password-change path so both ends enforce the same rule. */
export const MIN_PASSWORD_LENGTH = 8;

export const passwordProblem = (value: unknown): string | null => {
  if (typeof value !== 'string') return 'Password must be text';
  if (value.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  if (Buffer.byteLength(value, 'utf8') > 72) return 'Password must be 72 UTF-8 bytes or fewer';
  return null;
};
