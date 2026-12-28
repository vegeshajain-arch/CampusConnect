import dotenv from 'dotenv';
import connectDB from './config/db.js';
import createApp from './app.js';
import { startExpiryCheckJob } from './services/expiryService.js';
import { startSyncJob } from './jobs/syncJob.js';

dotenv.config();

const PORT = process.env.PORT || 5000;
const app = createApp();

const startServer = async () => {
  const dbStatus = await connectDB();

  if (dbStatus.connected) {
    startExpiryCheckJob();
    startSyncJob();
  }

  app.listen(PORT, () => {
    console.log(
      `[Server] CampusConnect API running on http://localhost:${PORT} (${process.env.NODE_ENV || 'development'})`
    );
  });
};

startServer();

export default app;
