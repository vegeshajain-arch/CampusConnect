import express from 'express';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';
import { getAdminDashboardStats } from '../controllers/opportunityController.js';
import {
  getSyncStatus,
  getSyncLogs,
  triggerProviderSync,
} from '../controllers/syncController.js';
import { listStudents } from '../controllers/adminStudentController.js';
import { syncRateLimiter } from '../middleware/rateLimitMiddleware.js';

const router = express.Router();

// Protect all admin endpoints
router.use(protect, requireAdmin);

// Phase 2 verification endpoint for admin-only access control
router.get('/access-check', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Admin access verified.',
    user: {
      id: req.user._id,
      email: req.user.email,
      role: req.user.role,
    },
  });
});

// Phase 3 live dashboard stats backed by MongoDB
router.get('/stats', getAdminDashboardStats);

// Phase 6 admin student directory
router.get('/students', listStudents);

// Phase 5 external data source synchronization routes
router.get('/sync/status', getSyncStatus);
router.get('/sync/logs', getSyncLogs);
router.post('/sync/:providerId', syncRateLimiter, triggerProviderSync);

// Catch-all for any unimplemented admin routes
router.all('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Admin endpoint not found: ${req.method} ${req.originalUrl}`,
  });
});

export default router;
