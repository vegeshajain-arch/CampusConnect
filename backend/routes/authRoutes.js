import express from 'express';
import {
  registerStudent,
  login,
  logout,
  getMe,
  updateProfile,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { loginRateLimiter, registerRateLimiter } from '../middleware/rateLimitMiddleware.js';

const router = express.Router();

router.post('/register', registerRateLimiter, registerStudent);
router.post('/login', loginRateLimiter, login);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

export default router;
