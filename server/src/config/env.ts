import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../../.env') });

const isProduction = process.env.NODE_ENV === 'production';

/**
 * Secrets that must never fall back to a shipped default. A guessable JWT
 * secret lets anyone mint an admin token, so in production we refuse to boot
 * rather than start in a silently-compromised state.
 */
const requireSecret = (name: string, devFallback: string): string => {
  const value = process.env[name];
  if (value && value.trim()) return value.trim();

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

export const env = {
  isProduction,
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,

  mongoUri: requireValue('MONGODB_URI', 'mongodb://127.0.0.1:27017/ashamei'),

  jwtAccessSecret: requireSecret('JWT_AT_SECRET', 'dev_only_access_secret_do_not_use_in_prod'),
  jwtRefreshSecret: requireSecret('JWT_RT_SECRET', 'dev_only_refresh_secret_do_not_use_in_prod'),

  accessTokenTtl: process.env.ACCESS_TOKEN_TTL || '15m',
  refreshTokenTtl: process.env.REFRESH_TOKEN_TTL || '7d',

  /** Comma-separated list of browser origins allowed to send credentialed requests. */
  corsOrigins: parseList(process.env.CORS_ORIGINS),

  /** Public origin of this API, used to build absolute upload URLs. */
  publicUrl: (process.env.PUBLIC_URL || '').replace(/\/$/, ''),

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
};

export default env;
