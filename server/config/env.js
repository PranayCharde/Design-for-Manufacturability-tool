import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const rawMongoUri = process.env.MONGODB_URI || process.env.MONGO_URL || '';

if (nodeEnv === 'production' && !rawMongoUri) {
  throw new Error('MONGODB_URI environment variable must be configured in production.');
}

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv,
  mongodbUri: rawMongoUri || 'mongodb://127.0.0.1:27017/machinex_cad',
  jwtSecret:
    process.env.JWT_SECRET ||
    (nodeEnv === 'test' ? 'test_secret_key_for_vitest_only' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  serveClient: process.env.SERVE_CLIENT !== 'false',
  crossSiteCookies: process.env.CROSS_SITE_COOKIES === 'true',
  seedDemoUsers: process.env.SEED_DEMO_USERS === 'true',
  supabaseUrl: (process.env.SUPABASE_URL || '').replace(/\/+$/, ''),
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  supabaseStorageBucket: process.env.SUPABASE_STORAGE_BUCKET || 'cad-files',
  maxUploadBytes: Number(process.env.MAX_UPLOAD_MB || 50) * 1024 * 1024,
};

if (!env.jwtSecret) {
  throw new Error('JWT_SECRET environment variable must be configured.');
}
