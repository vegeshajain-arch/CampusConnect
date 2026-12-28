import express from 'express';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import adminRoutes from './adminRoutes.js';
import opportunityRoutes from './opportunityRoutes.js';
import bookmarkRoutes from './bookmarkRoutes.js';
import eventRoutes from './eventRoutes.js';
import announcementRoutes from './announcementRoutes.js';

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/admin', adminRoutes);
router.use('/opportunities', opportunityRoutes);
router.use('/bookmarks', bookmarkRoutes);
router.use('/events', eventRoutes);
router.use('/announcements', announcementRoutes);

export default router;
