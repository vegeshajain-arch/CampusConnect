import dns from 'dns';

dns.setServers(['8.8.8.8', '1.1.1.1']);
import mongoose from 'mongoose';

/**
 * Establishes a MongoDB connection using MONGODB_URI.
 * Gracefully logs a warning in Phase 1 if MONGODB_URI is not configured yet
 * so the HTTP server foundation can still be verified locally.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri || mongoUri.includes('<username>') || mongoUri.includes('<cluster>')) {
    console.warn(
      '[DB] MONGODB_URI is not configured. Starting server without an active database connection.'
    );
    return { connected: false, reason: 'not_configured' };
  }

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[DB] MongoDB connected: ${conn.connection.host}`);
    return { connected: true, host: conn.connection.host };
  } catch (error) {
    console.error(`[DB] Connection failed: ${error.message}`);
    return { connected: false, reason: error.message };
  }
};

export default connectDB;
