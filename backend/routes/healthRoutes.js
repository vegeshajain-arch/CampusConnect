import express from 'express';
import mongoose from 'mongoose';

const router = express.Router();

const DB_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

router.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'CampusConnect API',
    phase: 1,
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    database: DB_STATES[mongoose.connection.readyState] || 'unknown',
  });
});

export default router;
