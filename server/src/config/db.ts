import mongoose from 'mongoose';
import env from './env';

mongoose.set('strictQuery', true);

const connectDB = async (): Promise<void> => {
  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 10_000,
      socketTimeoutMS: 45_000,
      maxPoolSize: 10,
      retryWrites: true,
    });
    console.log('✅ MongoDB connected');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);

    // In development the app is still useful against the in-memory fallbacks.
    // In production a database-less API would silently serve seed data as if it
    // were real, so fail loudly instead and let the platform restart us.
    if (env.isProduction) {
      throw new Error('Cannot start in production without a database connection.');
    }
    console.log('⚠️  Continuing without a database connection (development only).');
  }

  mongoose.connection.on('disconnected', () => console.warn('⚠️  MongoDB disconnected'));
  mongoose.connection.on('reconnected', () => console.log('✅ MongoDB reconnected'));
  mongoose.connection.on('error', (err) => console.error('❌ MongoDB error:', err.message));
};

export const disconnectDB = async (): Promise<void> => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log('MongoDB connection closed.');
  }
};

export const isDbConnected = (): boolean => mongoose.connection.readyState === 1;

export default connectDB;
