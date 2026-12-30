import dotenv from 'dotenv';
import connectDB, { disconnectDB } from './config/db.js';
import createApp from './app.js';
import { validateEnvironment } from './utils/validateEnv.js';
import { startExpiryCheckJob, stopExpiryCheckJob } from './services/expiryService.js';
import { startSyncJob, stopSyncJob } from './jobs/syncJob.js';

dotenv.config();

const PORT = process.env.PORT || 5000;
const app = createApp();

let httpServer = null;
let isShuttingDown = false;

const shutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`[Server] Received ${signal}. Starting graceful shutdown...`);
  stopExpiryCheckJob();
  stopSyncJob();

  const forceExitTimer = setTimeout(() => {
    console.error('[Server] Forced exit after shutdown timeout.');
    process.exit(1);
  }, 10000);
  if (typeof forceExitTimer.unref === 'function') {
    forceExitTimer.unref();
  }

  try {
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
      console.log('[Server] HTTP server closed.');
    }
    await disconnectDB();
    console.log('[Server] Graceful shutdown complete.');
    process.exit(0);
  } catch (error) {
    console.error(`[Server] Shutdown error: ${error.message}`);
    process.exit(1);
  }
};

const startServer = async () => {
  const envCheck = validateEnvironment();
  for (const warning of envCheck.warnings) {
    console.warn(`[Env] Warning: ${warning}`);
  }
  if (!envCheck.ok) {
    for (const err of envCheck.errors) {
      console.error(`[Env] Error: ${err}`);
    }
    process.exit(1);
  }

  const dbStatus = await connectDB();

  if (dbStatus.connected) {
    startExpiryCheckJob();
    startSyncJob();
  }

  httpServer = app.listen(PORT, () => {
    console.log(
      `[Server] CampusConnect API running on port ${PORT} (${process.env.NODE_ENV || 'development'})`
    );
  });

  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));

  process.on('unhandledRejection', (reason) => {
    console.error('[Process] Unhandled rejection:', reason instanceof Error ? reason.message : reason);
  });
};

startServer();

export default app;
