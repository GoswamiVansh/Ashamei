import dotenv from 'dotenv';
import path from 'path';
import { readSmtpConfig } from './smtp';

dotenv.config({ path: path.join(__dirname, '../../.env') });

const isProduction = process.env.NODE_ENV === 'production';

/**
 * Secrets that must never fall back to a shipped default. A guessable JWT
 * secret lets anyone mint an admin token, so in production we refuse to boot
 * rather than start in a silently-compromised state.
 */
const requireSecret = (name: string, devFallback: string): string => {
  const value = process.env[name];
  if (value && value.trim()) {
    if (isProduction && (value.trim().length < 32 || /replace_this|dev_only|changeme/i.test(value))) {
      throw new Error(`[config] ${name} must be a unique random secret of at least 32 characters.`);
    }
    return value.trim();
  }

  if (isProduction) {
    throw new Error(
      `[config] ${name} is required in production. Generate one with: openssl rand -hex 48`
    );
  }
  console.warn(`⚠️  ${name} is not set — using an insecure development fallback.`);
  return devFallback;
};

const requireValue = (name: string, devFallback: string): string => {
  const value = process.env[name];
  if (value && value.trim()) return value.trim();

  if (isProduction) {
    throw new Error(`[config] ${name} is required in production.`);
  }
  console.warn(`⚠️  ${name} is not set — falling back to "${devFallback}".`);
  return devFallback;
};

const parseList = (raw?: string): string[] =>
  (raw || '')
    .split(',')
    .map((entry) => entry.trim().replace(/\/$/, ''))
    .filter(Boolean);

const tokenMs = (raw: string): number => {
  const match = /^(\d+)(s|m|h|d)$/.exec(raw);
  if (!match || Number(match[1]) < 1) throw new Error('[config] Token lifetimes must use positive seconds, minutes, hours or days (e.g. 15m).');
  return Number(match[1]) * ({ s: 1000, m: 60000, h: 3600000, d: 86400000 }[match[2]]!);
};
const cookieSameSite = process.env.COOKIE_SAME_SITE || 'lax';
if (!['lax', 'strict', 'none'].includes(cookieSameSite)) throw new Error('[config] Invalid COOKIE_SAME_SITE');

export const env = {
  isProduction,
  nodeEnv: process.env.NODE_ENV || 'development',

  /**
   * `API_PORT` wins over `PORT` so a launcher that injects `PORT` for the
   * frontend (Vite dev servers, IDE run configs) cannot drag the API onto the
   * same socket. Hosting platforms that inject only `PORT` still work, because
   * `API_PORT` is unset there.
   */
  port: Number(process.env.API_PORT || process.env.PORT) || 5000,

  mongoUri: requireValue('MONGODB_URI', 'mongodb://127.0.0.1:27017/ashamei'),

  jwtAccessSecret: requireSecret('JWT_AT_SECRET', 'dev_only_access_secret_do_not_use_in_prod'),
  jwtRefreshSecret: requireSecret('JWT_RT_SECRET', 'dev_only_refresh_secret_do_not_use_in_prod'),

  accessTokenTtl: process.env.ACCESS_TOKEN_TTL || '15m',
  refreshTokenTtl: process.env.REFRESH_TOKEN_TTL || '7d',
  accessTokenMs: tokenMs(process.env.ACCESS_TOKEN_TTL || '15m'),
  refreshTokenMs: tokenMs(process.env.REFRESH_TOKEN_TTL || '7d'),
  cookieSameSite: cookieSameSite as 'lax' | 'strict' | 'none',
  trustProxy: Number(process.env.TRUST_PROXY_HOPS || 0),

  /** Comma-separated list of browser origins allowed to send credentialed requests. */
  corsOrigins: parseList(process.env.CORS_ORIGINS),

  /** Public origin of this API, used to build absolute upload URLs. */
  publicUrl: (process.env.PUBLIC_URL || '').replace(/\/$/, ''),

  /** Trusted frontend origin for password reset links; never derived from a request. */
  appUrl: (process.env.APP_URL || '').trim().replace(/\/$/, ''),
  smtp: readSmtpConfig(process.env),

  /** Where multer writes uploads. Point at a mounted disk in production. */
  uploadDir: process.env.UPLOAD_DIR || path.join(__dirname, '../../uploads'),
  maxUploadBytes: Number(process.env.MAX_UPLOAD_MB || 25) * 1024 * 1024,

  /**
   * Built client (vite's dist/). Resolves to client/dist from both src/config
   * and dist/config, so the repo layout and the Docker image agree. When it is
   * absent the server runs API-only.
   */
  clientDist: process.env.CLIENT_DIST || path.join(__dirname, '../../../client/dist'),

  /** Cookie domain, e.g. ".ashamei.in" when the API and site share a parent domain. */
  cookieDomain: process.env.COOKIE_DOMAIN || undefined,

  admin: {
    fullname: process.env.ADMIN_FULLNAME || 'Ashamei Admin',
    email: process.env.ADMIN_EMAIL || '',
    password: process.env.ADMIN_PASSWORD || '',
  },

  /**
   * Razorpay payment gateway. The key id is public (sent to the browser to open
   * Checkout); the key secret and webhook secret are server-only. When the key
   * pair is absent the API falls back to recording a donation intent without a
   * live payment. Accepts the common RAZARO* misspelling as an alias.
   */
  razorpay: {
    keyId: (process.env.RAZORPAY_KEY_ID || process.env.RAZAROPAY_API_KEY || '').trim(),
    keySecret: (process.env.RAZORPAY_KEY_SECRET || process.env.RAZAROPAY_SECRET || '').trim(),
    webhookSecret: (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim(),
  },
};

if (isProduction && env.jwtAccessSecret === env.jwtRefreshSecret) throw new Error('[config] Access and refresh secrets must differ.');
if (!Number.isInteger(env.trustProxy) || env.trustProxy < 0) throw new Error('[config] Invalid TRUST_PROXY_HOPS');
if (!Number.isFinite(env.maxUploadBytes) || env.maxUploadBytes <= 0) throw new Error('[config] Invalid MAX_UPLOAD_MB');
export default env;
