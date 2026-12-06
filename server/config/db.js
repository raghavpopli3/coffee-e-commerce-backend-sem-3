import mongoose from 'mongoose';
import { env } from './env.js';

export function sanitizeMongoUri(rawUri) {
  return String(rawUri || '')
    .trim()
    .replace(/^['"]|['"]$/g, '');
}

export function describeMongoTarget(uri) {
  try {
    const cleaned = sanitizeMongoUri(uri);
    const match = cleaned.match(/^(mongodb(?:\+srv)?:\/\/)(?:[^@]+@)?([^/?]+)/i);
    if (!match) return 'invalid-uri-format';
    return `${match[1]}${match[2]}`;
  } catch {
    return 'unknown-target';
  }
}

export async function connectDB({ exitOnError = true } = {}) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const uri = sanitizeMongoUri(env.MONGODB_URI);

  if (!globalThis._mongooseConnectPromise) {
    mongoose.set('strictQuery', true);
    globalThis._mongooseConnectPromise = mongoose
      .connect(uri, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 8000,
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
