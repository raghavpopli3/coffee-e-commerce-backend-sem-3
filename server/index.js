if (process.argv.includes('--prod')) {
  process.env.NODE_ENV = 'production';
}

import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { ensureSeeded } from './utils/seedData.js';

async function startServer() {
  await connectDB();
  await ensureSeeded();
  const app = createApp();

  app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`Tasting Bar API listening on http://localhost:${env.PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start API server:', err);
  process.exit(1);
});
