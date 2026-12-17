import { afterEach, describe, expect, it, vi } from 'vitest';
import { env } from '../config/env.js';
import { readCadBinary, saveCadBinary } from '../services/storage/cadStorage.js';

describe('CAD Storage Adapter', () => {
  const origUrl = env.supabaseUrl;
  const origKey = env.supabaseServiceRoleKey;

  afterEach(() => {
    env.supabaseUrl = origUrl;
    env.supabaseServiceRoleKey = origKey;
    vi.restoreAllMocks();
  });

  it('uses Supabase Storage REST API when configured', async () => {
    env.supabaseUrl = 'https://demo-proj.supabase.co';
    env.supabaseServiceRoleKey = 'test-service-role-key';
    const sample = Buffer.from('solid test\nendsolid test');

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({ Key: 'cad-files/mock.stl' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(sample, { status: 200 }));

    const saved = await saveCadBinary({ buffer: sample, format: 'stl' });
    expect(saved.storageKey).toMatch(/\.stl$/);
    expect(fetchSpy).toHaveBeenCalledWith(
      `https://demo-proj.supabase.co/storage/v1/object/cad-files/${saved.storageKey}`,
      expect.objectContaining({ method: 'POST' })
    );

    const downloaded = await readCadBinary(saved.storageKey);
    expect(downloaded.toString('utf8')).toBe('solid test\nendsolid test');
  });
});

