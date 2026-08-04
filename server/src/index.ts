import express from 'express';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import connectDB from './config/db';
import contactRoutes from './routes/contact';
import donationRoutes from './routes/donation';
import volunteerRoutes from './routes/volunteer';
import partnershipRoutes from './routes/partnership';
import csrRoutes from './routes/csr';
import newsletterRoutes from './routes/newsletter';
import programsRoutes from './routes/programs';
import adminRoutes from './routes/admin';
import blogRoutes from './routes/blog';
import blogBannerRoutes from './routes/blogBanner';
import authRoutes from './routes/auth';
import errorHandler from './middleware/errorHandler';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    // Allow any localhost or 127.0.0.1 port
    if (/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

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
app.use('/api/auth', authRoutes);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', message: 'Ashamei Foundation API is running' });
});

// Error handler
app.use(errorHandler);

// Start server
const startServer = async () => {
  // Try to connect to MongoDB (non-blocking)
  await connectDB();

  app.listen(PORT, () => {
    console.log(`🚀 Ashamei Foundation API running on port ${PORT}`);
    console.log(`📡 Health check: http://localhost:${PORT}/api/health`);
  });
};

startServer();
