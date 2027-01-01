import User from '../models/User.js';
import { verifyToken } from '../utils/token.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * Verifies the Bearer JWT token and attaches the current user to req.user.
 */
export const protect = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401);
    throw new Error('Authentication required. Please sign in.');
  }

  const token = authHeader.split(' ')[1]?.trim();
  if (!token) {
    res.status(401);
    throw new Error('Authentication token is missing.');
  }

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch (err) {
    res.status(401);
    if (err.name === 'TokenExpiredError') {
      throw new Error('Session expired. Please sign in again.');
    }
    throw new Error('Invalid authentication token.');
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    res.status(401);
    throw new Error('Account no longer exists.');
  }

  // Reject stale tokens if the account's database role changed since token issuance
  if (decoded.role && decoded.role !== user.role) {
    res.status(401);
    throw new Error('Session role has changed. Please sign in again.');
  }

  req.user = user;
  next();
});

/**
 * Restricts route access to users matching one of the supplied roles.
 */
export const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    res.status(401);
    return next(new Error('Authentication required.'));
  }

  if (!allowedRoles.includes(req.user.role)) {
    res.status(403);
    return next(new Error('Access denied. Insufficient permissions.'));
  }

  return next();
};

export const requireAdmin = authorizeRoles('admin');
export const requireStudent = authorizeRoles('student');
