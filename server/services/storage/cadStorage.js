import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const STORAGE_ROOT = path.resolve(__dirname, '../../storage/cad');

export async function ensureStorageDir() {
  await fs.mkdir(STORAGE_ROOT, { recursive: true });
}

export async function saveCadBinary({ buffer, format }) {
  await ensureStorageDir();
  const safeExt = String(format || 'bin').replace(/[^a-z0-9]/gi, '').toLowerCase();
  const key = `${crypto.randomUUID()}.${safeExt}`;
  const fullPath = path.join(STORAGE_ROOT, key);
  await fs.writeFile(fullPath, buffer);
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  return { storageKey: key, sha256 };
}

export async function readCadBinary(storageKey) {
  if (!storageKey || storageKey.includes('..') || storageKey.includes('/') || storageKey.includes('\\')) {
    return null;
  }
  const fullPath = path.join(STORAGE_ROOT, storageKey);
  try {
    return await fs.readFile(fullPath);
  } catch {
    return null;
  }
}

