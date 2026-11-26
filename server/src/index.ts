import fs from 'fs';
import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import env from './config/env';
import { uploadDir } from './config/upload';
import { createOptimizedUploadHandler } from './middleware/optimizedUploads';
import connectDB, { disconnectDB, isDbConnected } from './config/db';
import contactRoutes from './routes/contact';
import donationRoutes from './routes/donation';
import volunteerRoutes from './routes/volunteer';
import partnershipRoutes from './routes/partnership';
import csrRoutes from './routes/csr';
import newsletterRoutes from './routes/newsletter';
import programsRoutes from './routes/programs';
import adminRoutes from './routes/admin';
import reelsRoutes from './routes/reels';
import blogRoutes from './routes/blog';
import blogBannerRoutes from './routes/blogBanner';
import pillarGalleryRoutes from './routes/pillarGallery';
import authRoutes from './routes/auth';
import webhookRoutes from './routes/webhooks';
import applicationRoutes from './routes/application';
import contentRoutes from './routes/content';
import errorHandler, { notFoundHandler } from './middleware/errorHandler';
import { apiLimiter, sanitizeRequest, csrfProtection } from './middleware/security';

const app = express();

// Render/Railway/Fly terminate TLS upstream. Without this, `secure` cookies are
// dropped and rate limiting buckets every client under the proxy's IP.
app.set('trust proxy', env.trustProxy);
app.disable('x-powered-by');

app.use(
  helmet({
    // COEP would only block the site from embedding these images cross-origin.
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    // Tuned to the SPA this server also serves. /uploads overrides it below
    // with a sandboxed policy of its own.
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        // Razorpay Checkout loads its widget script from checkout.razorpay.com.
        scriptSrc: ["'self'", 'https://checkout.razorpay.com'],
        // React, framer-motion and gsap write inline styles.
        styleSrc: ["'self'", "'unsafe-inline'"],
        // Admins paste external image/video URLs (Unsplash, CDNs) into posts.
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        mediaSrc: ["'self'", 'blob:', 'https:'],
        fontSrc: ["'self'", 'data:'],
        // Razorpay Checkout calls its own API/analytics hosts from the browser.
        connectSrc: ["'self'", 'https://*.razorpay.com', 'https://lumberjack.razorpay.com'],
        // The Razorpay payment widget renders inside an iframe it owns.
        frameSrc: ["'self'", 'https://api.razorpay.com', 'https://checkout.razorpay.com'],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        // TLS is terminated upstream; upgrading would break plain-http local runs.
        upgradeInsecureRequests: null,
      },
    },
  })
);
app.use(compression());

// Vite content-hashes everything in dist/assets, so those bytes never change
// behind a URL and can be cached for a year. Everything else in dist/ came
// from public/ and keeps its name across deploys, so it revalidates hourly.
// `index: false` hands `/` to the SPA catch-all, which serves index.html
// uncached — it names the hashed files, so it must never be stale.
const clientIndex = path.join(env.clientDist, 'index.html');
const serveClient = fs.existsSync(clientIndex);
const clientFallback = fs.existsSync(path.join(env.clientDist, 'app.html')) ? path.join(env.clientDist, 'app.html') : clientIndex;

if (serveClient) {
  app.use('/assets', express.static(path.join(env.clientDist, 'assets'), { immutable: true, maxAge: '1y' }));
  // Serve each prerendered route's own heading/metadata, without stale HTML.
  app.get('*', (req, res, next) => {
    if (/^\/(api|uploads|assets)(\/|$)/.test(req.path)) return next();
    let pathname: string;
    try { pathname = decodeURIComponent(req.path); } catch { return next(); }
    const root = path.resolve(env.clientDist);
    if (pathname.endsWith('/index.html')) {
      const alias = path.resolve(root, '.' + pathname);
      if (alias.startsWith(root + path.sep) && fs.existsSync(alias)) {
        const query = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
        return res.redirect(308, (pathname.slice(0, -11) || '/') + query);
      }
    }
    const documentPath = path.resolve(root, '.' + pathname, 'index.html');
    if (!documentPath.startsWith(root + path.sep) || !fs.existsSync(documentPath)) return next();
    res.setHeader('Cache-Control', 'no-cache');
    return res.sendFile(documentPath);
  });
  app.use(express.static(env.clientDist, {
    index: false, redirect: false, maxAge: '1h',
    setHeaders: (res, filename) => {
      if (filename.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
    },
  }));
}

// The SPA calls the API on its own origin when served from here, and browsers
// still send Origin on same-origin POSTs.
const allowedOrigins = [...env.corsOrigins, env.publicUrl].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Same-origin, curl, and server-to-server requests carry no Origin header.
      if (!origin) return callback(null, true);

      const normalized = origin.replace(/\/$/, '');

      if (allowedOrigins.includes(normalized)) return callback(null, true);

      // Local development ports stay open outside production only.
      if (!env.isProduction && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(normalized)) {
        return callback(null, true);
      }

      return callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })
);

// Capture the raw request bytes so the Razorpay webhook can verify its HMAC
// signature over exactly what was sent (a re-serialised body would not match).
app.use(express.json({
  limit: '1mb',
  verify: (req, _res, buf) => { (req as express.Request & { rawBody?: Buffer }).rawBody = buf; },
}));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());
app.use(sanitizeRequest);

// Uploaded media. `dotfiles: deny` blocks /uploads/.env style probes, and
// `index: false` stops directory listings.
app.use(
  '/uploads',
  createOptimizedUploadHandler(uploadDir),
  express.static(uploadDir, {
    dotfiles: 'deny',
    index: false,
    maxAge: '7d',
    setHeaders: (res, filePath) => {
      // Force download semantics for anything the browser might execute inline.
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      // Browsers refuse to render a PDF inside a sandboxed document, so
      // uploaded documents are offered as downloads instead.
      if (path.extname(filePath).toLowerCase() === '.pdf') res.setHeader('Content-Disposition', 'attachment');
    },
  })
);

// Health check — must stay above the rate limiter so uptime probes are never throttled.
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    message: 'Ashamei Foundation API is running',
    env: env.nodeEnv,
    uptime: Math.round(process.uptime()),
  });
});

app.get('/api/ready', (_req, res) => {
  res.status(isDbConnected() ? 200 : 503).json({ status: isDbConnected() ? 'ready' : 'unavailable' });
});

app.use('/api', apiLimiter);
app.use('/api', (_req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
app.use('/api/webhooks', webhookRoutes);
app.use('/api', csrfProtection);
app.use('/api', (req, res, next) => {
  if (!isDbConnected() && !req.path.startsWith('/programs')) return res.status(503).json({ success: false, message: 'Service temporarily unavailable. Please try again shortly.' });
  return next();
});

// API Routes
app.use('/api/contact', contactRoutes);
app.use('/api/donate', donationRoutes);
app.use('/api/volunteer', volunteerRoutes);
app.use('/api/partnership', partnershipRoutes);
app.use('/api/csr', csrRoutes);
app.use('/api/newsletter', newsletterRoutes);
app.use('/api/programs', programsRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api/blogs', blogRoutes);
app.use('/api/blog-banner', blogBannerRoutes);
app.use('/api/pillar-galleries', pillarGalleryRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/applications', applicationRoutes);
// Public read-only views of admin-managed content (reels, reviews, resources).
app.use('/api', contentRoutes);

// Multer rejections (size/type) surface as errors, not 500s.
app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err instanceof multer.MulterError) {
    const maxFileSize = (err as multer.MulterError & { maxFileSize?: number }).maxFileSize ?? env.maxUploadBytes;
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? `File is too large. Maximum size is ${maxFileSize / 1024 / 1024}MB.`
        : err.message;
    return res.status(413).json({ success: false, message });
  }
  if (err instanceof Error && err.message.startsWith('Unsupported file type')) {
    return res.status(415).json({ success: false, message: err.message });
  }
  return next(err);
});

// Unknown API, upload and asset paths stay real 404s; the catch-all below must
// never answer them with index.html.
app.use(['/api', '/uploads', '/assets'], notFoundHandler);

// SPA catch-all: every other GET is a client-side route.
if (serveClient) {
  app.get('*', (req, res, next) => {
    if (path.extname(req.path)) return next();
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(clientFallback);
  });
}

app.use(notFoundHandler);
app.use(errorHandler);

const startServer = async () => {
  await connectDB();

  const server = app.listen(env.port, () => {
    console.log(`🚀 Ashamei Foundation API running on port ${env.port} [${env.nodeEnv}]`);
    console.log(`📡 Health check: /api/health`);
    console.log(serveClient ? `🖥️  Serving client from ${env.clientDist}` : '🖥️  No client build found — API only.');
    if (env.isProduction && allowedOrigins.length === 0) {
      console.warn('⚠️  CORS_ORIGINS is empty — browsers will be blocked from calling this API.');
    }
  });

  // Platforms send SIGTERM before replacing a container. Drain in-flight
  // requests and close the DB pool so nothing is cut off mid-write.
  const shutdown = (signal: string) => {
    console.log(`\n${signal} received — shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => {
      console.error('Forced shutdown after 15s timeout.');
      process.exit(1);
    }, 15_000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('unhandledRejection', (reason) => {
    console.error('❌ Unhandled rejection:', reason);
  });
};

if (require.main === module) startServer().catch((error) => {
  console.error('❌ Failed to start server:', error);
  process.exit(1);
});

export default app;
