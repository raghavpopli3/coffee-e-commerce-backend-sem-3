import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { seedDatabase } from './utils/seedData.js';

async function runSeed() {
  await connectDB();
  await seedDatabase({ forceReset: true });
  await mongoose.connection.close();
}

runSeed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
