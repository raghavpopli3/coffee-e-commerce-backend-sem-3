import { createApp } from '../server/app.js';
import { connectDB } from '../server/config/db.js';
import { ensureSeeded } from '../server/utils/seedData.js';

const app = createApp();

async function initServerless() {
  if (!globalThis._tastingBarInitPromise) {
    globalThis._tastingBarInitPromise = (async () => {
      await connectDB({ exitOnError: false });
      await ensureSeeded();
    })().catch((err) => {
      globalThis._tastingBarInitPromise = null;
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
      message:
        'Database connection failed. Check MONGODB_URI and MongoDB Atlas Network Access settings.',
    });
  }
}
