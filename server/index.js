import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { createApp } from './app.js';
import { ensureSeedData } from './seeds/seedDatabase.js';

async function start() {
  await connectDatabase();
  await ensureSeedData();

  const app = createApp();
  app.listen(env.port, '0.0.0.0', () => {
    console.log(`MachineX CAD API listening on http://0.0.0.0:${env.port} (${env.nodeEnv})`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
