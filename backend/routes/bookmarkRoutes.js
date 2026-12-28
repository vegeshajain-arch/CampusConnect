import express from 'express';
import {
  addBookmark,
  removeBookmark,
  getMyBookmarks,
} from '../controllers/bookmarkController.js';
import { protect, requireStudent } from '../middleware/authMiddleware.js';

const router = express.Router();

// Only authenticated students can manage their own bookmarks
router.use(protect, requireStudent);

router.get('/', getMyBookmarks);
router.post('/:opportunityId', addBookmark);
router.delete('/:opportunityId', removeBookmark);

export default router;
