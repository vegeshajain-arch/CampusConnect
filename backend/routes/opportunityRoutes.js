import express from 'express';
import {
  listOpportunities,
  getOpportunityById,
  createOpportunity,
  updateOpportunity,
  updateOpportunityStatus,
  deleteOpportunity,
  getStudentDashboardData,
} from '../controllers/opportunityController.js';
import { protect, requireAdmin, requireStudent } from '../middleware/authMiddleware.js';

const router = express.Router();

// Dashboard summary route must be declared before /:id
router.get('/dashboard/student', protect, requireStudent, getStudentDashboardData);

// Shared authenticated browse & details routes
router.get('/', protect, listOpportunities);
router.get('/:id', protect, getOpportunityById);

// Admin-only management routes
router.post('/', protect, requireAdmin, createOpportunity);
router.put('/:id', protect, requireAdmin, updateOpportunity);
router.patch('/:id/status', protect, requireAdmin, updateOpportunityStatus);
router.delete('/:id', protect, requireAdmin, deleteOpportunity);

export default router;
