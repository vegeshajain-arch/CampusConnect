import mongoose from 'mongoose';
import Announcement, {
  ANNOUNCEMENT_CATEGORIES,
  ANNOUNCEMENT_PRIORITIES,
} from '../models/Announcement.js';
import asyncHandler from '../utils/asyncHandler.js';
import { validateAnnouncementPayload } from '../utils/eventValidators.js';

const PRIORITY_WEIGHT = { Urgent: 3, Important: 2, Normal: 1 };

const formatAnnouncement = (doc) => {
  const obj = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
  delete obj.__v;
  const isExpired = new Date(obj.expiryDate).getTime() < Date.now();
  return {
    ...obj,
    isExpired,
  };
};

/**
 * @desc    List announcements (students always receive active non-expired only)
 * @route   GET /api/announcements
 * @access  Private
 */
export const listAnnouncements = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const now = new Date();
  const filter = {};

  const statusQuery = typeof req.query.status === 'string' ? req.query.status.trim() : '';
  const priorityQuery = typeof req.query.priority === 'string' ? req.query.priority.trim() : '';
  const categoryQuery = typeof req.query.category === 'string' ? req.query.category.trim() : '';

  if (!isAdmin) {
    filter.expiryDate = { $gte: now };
  } else if (statusQuery === 'active') {
    filter.expiryDate = { $gte: now };
  } else if (statusQuery === 'expired') {
    filter.expiryDate = { $lt: now };
  }

  if (priorityQuery) {
    if (!ANNOUNCEMENT_PRIORITIES.includes(priorityQuery)) {
      res.status(400);
      throw new Error(`Priority must be one of: ${ANNOUNCEMENT_PRIORITIES.join(', ')}.`);
    }
    filter.priority = priorityQuery;
  }

  if (categoryQuery) {
    if (!ANNOUNCEMENT_CATEGORIES.includes(categoryQuery)) {
      res.status(400);
      throw new Error(`Category must be one of: ${ANNOUNCEMENT_CATEGORIES.join(', ')}.`);
    }
    filter.category = categoryQuery;
  }

  const raw = await Announcement.find(filter).sort({ createdAt: -1 }).lean();

  // Sort urgent/important items first, then newest
  raw.sort((a, b) => {
    const pDiff = (PRIORITY_WEIGHT[b.priority] || 0) - (PRIORITY_WEIGHT[a.priority] || 0);
    if (pDiff !== 0) return pDiff;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  res.status(200).json({
    success: true,
    count: raw.length,
    announcements: raw.map(formatAnnouncement),
  });
});

/**
 * @desc    Get single announcement by ID
 * @route   GET /api/announcements/:id
 * @access  Private
 */
export const getAnnouncementById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400);
    throw new Error('Invalid announcement identifier.');
  }

  const announcement = await Announcement.findById(id).lean();
  if (!announcement) {
    res.status(404);
    throw new Error('Announcement not found.');
  }

  res.status(200).json({
    success: true,
    announcement: formatAnnouncement(announcement),
  });
});

/**
 * @desc    Create an announcement (admin only)
 * @route   POST /api/announcements
 * @access  Admin
 */
export const createAnnouncement = asyncHandler(async (req, res) => {
  const { isValid, errors, data } = validateAnnouncementPayload(req.body, { isUpdate: false });
  if (!isValid) {
    res.status(400);
    throw new Error(errors.join(' '));
  }

  const announcement = await Announcement.create({
    ...data,
    createdBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: 'Announcement published successfully.',
    announcement: formatAnnouncement(announcement),
  });
});

/**
 * @desc    Update an announcement (admin only)
 * @route   PUT /api/announcements/:id
 * @access  Admin
 */
export const updateAnnouncement = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400);
    throw new Error('Invalid announcement identifier.');
  }

  const announcement = await Announcement.findById(id);
  if (!announcement) {
    res.status(404);
    throw new Error('Announcement not found.');
  }

  const { isValid, errors, data } = validateAnnouncementPayload(req.body, { isUpdate: true });
  if (!isValid) {
    res.status(400);
    throw new Error(errors.join(' '));
  }

  if (Object.keys(data).length === 0) {
    res.status(400);
    throw new Error('No valid fields provided to update.');
  }

  Object.assign(announcement, data);
  await announcement.save();

  res.status(200).json({
    success: true,
    message: 'Announcement updated successfully.',
    announcement: formatAnnouncement(announcement),
  });
});

/**
 * @desc    Delete an announcement (admin only)
 * @route   DELETE /api/announcements/:id
 * @access  Admin
 */
export const deleteAnnouncement = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400);
    throw new Error('Invalid announcement identifier.');
  }

  const deleted = await Announcement.findByIdAndDelete(id);
  if (!deleted) {
    res.status(404);
    throw new Error('Announcement not found.');
  }

  res.status(200).json({
    success: true,
    message: 'Announcement deleted successfully.',
    id: deleted._id,
  });
});
