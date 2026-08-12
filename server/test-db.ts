import mongoose from 'mongoose';
import env from './src/config/env';

console.log('Testing connection to:', env.mongoUri);
mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 })
  .then(() => {
    console.log('✅ SUCCESSFULLY CONNECTED TO ATLAS');
    process.exit(0);
  })
  .catch(e => {
    console.error('❌ FAILED TO CONNECT TO ATLAS:', e.message);
    process.exit(1);
  });
