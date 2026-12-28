import express from 'express';
import {
  listAnnouncements,
  getAnnouncementById,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} from '../controllers/announcementController.js';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Shared authenticated read routes
router.get('/', protect, listAnnouncements);
router.get('/:id', protect, getAnnouncementById);

// Admin-only announcement management
router.post('/', protect, requireAdmin, createAnnouncement);
router.put('/:id', protect, requireAdmin, updateAnnouncement);
router.delete('/:id', protect, requireAdmin, deleteAnnouncement);

export default router;
