import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { env } from '../../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const STORAGE_ROOT = path.resolve(__dirname, '../../storage/cad');

function isSupabaseConfigured() {
  return Boolean(env.supabaseUrl && env.supabaseServiceRoleKey);
}

export async function ensureStorageDir() {
  await fs.mkdir(STORAGE_ROOT, { recursive: true });
}

export async function saveCadBinary({ buffer, format }) {
  const safeExt = String(format || 'bin').replace(/[^a-z0-9]/gi, '').toLowerCase();
  const key = `${crypto.randomUUID()}.${safeExt}`;
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');

  if (isSupabaseConfigured()) {
    const endpoint = `${env.supabaseUrl}/storage/v1/object/${encodeURIComponent(env.supabaseStorageBucket)}/${key}`;
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.supabaseServiceRoleKey}`,
        apikey: env.supabaseServiceRoleKey,
        'Content-Type': 'application/octet-stream',
        'x-upsert': 'true',
      },
      body: buffer,
    });
    if (!resp.ok) {
      const detail = await resp.text().catch(() => '');
      throw new Error(`Supabase storage upload failed (${resp.status}): ${detail}`);
    }
    return { storageKey: key, sha256 };
  }

  await ensureStorageDir();
  const fullPath = path.join(STORAGE_ROOT, key);
  await fs.writeFile(fullPath, buffer);
  return { storageKey: key, sha256 };
}

export async function readCadBinary(storageKey) {
  if (!storageKey || storageKey.includes('..') || storageKey.includes('/') || storageKey.includes('\\')) {
    return null;
  }

  if (isSupabaseConfigured()) {
    const endpoint = `${env.supabaseUrl}/storage/v1/object/${encodeURIComponent(env.supabaseStorageBucket)}/${encodeURIComponent(storageKey)}`;
    const resp = await fetch(endpoint, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${env.supabaseServiceRoleKey}`,
        apikey: env.supabaseServiceRoleKey,
      },
    });
    if (!resp.ok) return null;
    return Buffer.from(await resp.arrayBuffer());
  }

  const fullPath = path.join(STORAGE_ROOT, storageKey);
  try {
    return await fs.readFile(fullPath);
  } catch {
    return null;
  }
}
