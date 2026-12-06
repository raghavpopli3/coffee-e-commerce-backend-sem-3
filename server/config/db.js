import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB({ exitOnError = true } = {}) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!globalThis._mongooseConnectPromise) {
    mongoose.set('strictQuery', true);
    globalThis._mongooseConnectPromise = mongoose
      .connect(env.MONGODB_URI, {
        bufferCommands: false,
      })
      .then((conn) => {
        console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
        return conn;
      })
      .catch((error) => {
        globalThis._mongooseConnectPromise = null;
        throw error;
      });
  }

  try {
    return await globalThis._mongooseConnectPromise;
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    if (exitOnError) {
      process.exit(1);
    }
    throw error;
  }
}
