import mongoose from 'mongoose';
import { createApp } from '../server/app.js';
import { connectDB, describeMongoTarget } from '../server/config/db.js';
import { env } from '../server/config/env.js';
import { ensureSeeded } from '../server/utils/seedData.js';

const app = createApp();

async function initServerless() {
  if (mongoose.connection.readyState === 1 && globalThis._tastingBarSeeded) {
    return;
  }

  if (!globalThis._tastingBarInitPromise) {
    globalThis._tastingBarInitPromise = (async () => {
      await connectDB({ exitOnError: false });
      await ensureSeeded();
      globalThis._tastingBarSeeded = true;
    })().catch((err) => {
      globalThis._tastingBarInitPromise = null;
      globalThis._tastingBarSeeded = false;
      throw err;
    });
  }

  return globalThis._tastingBarInitPromise;
}

export default async function handler(req, res) {
  try {
    await initServerless();
    return app(req, res);
  } catch (err) {
    console.error('Vercel serverless initialization error:', err);
    return res.status(500).json({
      success: false,
      message: 'Database connection or startup failed.',
      reason: err?.message || 'Unknown error',
      mongoTarget: describeMongoTarget(env.MONGODB_URI),
      hasEnvMongoUri: Boolean(process.env.MONGODB_URI),
    });
  }
}
