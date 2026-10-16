import mongoose from 'mongoose';
import env from './env';

mongoose.set('strictQuery', true);

const RETRY_DELAY_MS = 5_000;
let retryTimer: NodeJS.Timeout | undefined;
let connectionAttempt: Promise<void> | undefined;
let stopping = false;

mongoose.connection.on('disconnected', () => console.warn('⚠️  MongoDB disconnected'));
mongoose.connection.on('reconnected', () => console.log('✅ MongoDB reconnected'));
mongoose.connection.on('error', (err) => console.error('❌ MongoDB error:', err.message));

const attemptConnection = async (): Promise<void> => {
  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 10_000,
      socketTimeoutMS: 45_000,
      maxPoolSize: 10,
      retryWrites: true,
    });
    if (!stopping) console.log('✅ MongoDB connected');
  } catch (error) {
    if (stopping) return;
    console.error('❌ MongoDB connection error:', error);

    // Production startup must fail so the platform can restart the service.
    if (env.isProduction) {
      throw new Error('Cannot start in production without a database connection.');
    }

    // Mongoose reconnects after an established connection drops, but not after
    // an initial connection failure. Keep the API unavailable until a retry
    // succeeds, allowing local MongoDB to start after the development server.
    console.warn('⚠️  Database unavailable. Retrying in 5 seconds (development only).');
    retryTimer = setTimeout(() => {
      retryTimer = undefined;
      void connectDB().catch((retryError) => console.error('❌ MongoDB retry error:', retryError));
    }, RETRY_DELAY_MS);
    retryTimer.unref();
  }
};

const connectDB = (): Promise<void> => {
  if (stopping || mongoose.connection.readyState === 1) return Promise.resolve();
  if (connectionAttempt) return connectionAttempt;
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = undefined;
  }

  connectionAttempt = attemptConnection().finally(() => {
    connectionAttempt = undefined;
  });
  return connectionAttempt;
};

export const disconnectDB = async (): Promise<void> => {
  stopping = true;
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = undefined;
  }
  // A connection completing during shutdown must be closed before returning.
  await connectionAttempt?.catch(() => {});
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log('MongoDB connection closed.');
  }
};

export const isDbConnected = (): boolean => mongoose.connection.readyState === 1;

export default connectDB;
