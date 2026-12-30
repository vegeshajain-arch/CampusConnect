import express from 'express';
import {
  listEvents,
  getRegisteredEvents,
  getEventById,
  registerForEvent,
  cancelEventRegistration,
  createEvent,
  updateEvent,
  deleteEvent,
  getEventRegistrations,
  getImageUploadStatus,
  uploadEventImageHandler,
  cleanupEventImageHandler,
} from '../controllers/eventController.js';
import { protect, requireAdmin, requireStudent } from '../middleware/authMiddleware.js';
import { handleEventImageUpload } from '../middleware/uploadMiddleware.js';
import {
  eventActionRateLimiter,
  uploadRateLimiter,
} from '../middleware/rateLimitMiddleware.js';

const router = express.Router();

// Admin image upload routes (must come before /:id)
router.get('/upload-status', protect, requireAdmin, getImageUploadStatus);
router.post(
  '/upload-image',
  protect,
  requireAdmin,
  uploadRateLimiter,
  handleEventImageUpload,
  uploadEventImageHandler
);
router.delete('/upload-image', protect, requireAdmin, uploadRateLimiter, cleanupEventImageHandler);

// Student registered events list must come before /:id
router.get('/registered', protect, requireStudent, getRegisteredEvents);

// Shared authenticated browse & details
router.get('/', protect, listEvents);
router.get('/:id', protect, getEventById);

// Student registration & cancellation
router.post('/:id/register', protect, requireStudent, eventActionRateLimiter, registerForEvent);
router.delete('/:id/register', protect, requireStudent, eventActionRateLimiter, cancelEventRegistration);

// Admin-only event management
router.post('/', protect, requireAdmin, createEvent);
router.put('/:id', protect, requireAdmin, updateEvent);
router.delete('/:id', protect, requireAdmin, deleteEvent);
router.get('/:id/registrations', protect, requireAdmin, getEventRegistrations);

export default router;
