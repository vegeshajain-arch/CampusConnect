import dns from 'dns';
import mongoose from 'mongoose';

// Only apply public DNS fallback in local dev (never override cloud/Render DNS)
if (process.env.NODE_ENV !== 'production' && process.env.DISABLE_PUBLIC_DNS_FALLBACK !== 'true') {
  try {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  } catch {
    // Non-fatal fallback
  }
}

let listenersAttached = false;

const attachConnectionListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('error', (error) => {
    console.error(`[DB] Runtime error: ${error.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[DB] MongoDB disconnected.');
  });
};

/**
 * Establishes a MongoDB connection using MONGODB_URI.
 * Handles missing/unreachable DBs safely without crashing the process during startup checks.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri || mongoUri.includes('<username>') || mongoUri.includes('<cluster>')) {
    console.warn(
      '[DB] MONGODB_URI is not configured. Starting server without an active database connection.'
    );
    return { connected: false, reason: 'not_configured' };
  }

  attachConnectionListeners();

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 8000,
    });
    console.log(`[DB] MongoDB connected: ${conn.connection.host}`);
    return { connected: true, host: conn.connection.host };
  } catch (error) {
    console.error(`[DB] Connection failed: ${error.message}`);
    return { connected: false, reason: error.message };
  }
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

export default connectDB;
