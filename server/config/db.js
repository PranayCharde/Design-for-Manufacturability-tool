import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDatabase(uri = env.mongodbUri) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  const masked = uri.replace(/\/\/([^:]+):([^@]+)@/, '//$1:***@');
  console.log(`[DB] Connecting to ${masked}`);
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
  console.log('[DB] MongoDB connected.');
  return mongoose.connection;
}
