import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { createApp } from './app.js';
import { ensureSeedData } from './seeds/seedDatabase.js';

async function start() {
  console.log(`[Boot] Starting MachineX CAD API in ${env.nodeEnv} mode on port ${env.port}...`);
  console.log(
    `[Storage] Using ${
      env.supabaseUrl && env.supabaseServiceRoleKey
        ? `Supabase Storage bucket "${env.supabaseStorageBucket}"`
        : 'local disk storage (server/storage/cad)'
    }`
  );
  await connectDatabase();
  await ensureSeedData();

  const app = createApp();
  app.listen(env.port, '0.0.0.0', () => {
    console.log(`MachineX CAD API listening on http://0.0.0.0:${env.port} (${env.nodeEnv})`);
  });
}

start().catch((err) => {
  console.error('[Boot Error] Failed to start server:', err?.message || err);
  process.exit(1);
});
