import mongoose from 'mongoose';
import Bookmark from '../models/Bookmark.js';
import Opportunity from '../models/Opportunity.js';
import asyncHandler from '../utils/asyncHandler.js';
import { isDeadlineExpired, markExpiredOpportunities } from '../services/expiryService.js';

/**
 * @desc    Bookmark an opportunity for the authenticated student
 * @route   POST /api/bookmarks/:opportunityId
 * @access  Student
 */
export const addBookmark = asyncHandler(async (req, res) => {
  const { opportunityId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(opportunityId)) {
    res.status(400);
    throw new Error('Invalid opportunity identifier.');
  }

  const opportunity = await Opportunity.findById(opportunityId);
  if (!opportunity) {
    res.status(404);
    throw new Error('Opportunity not found.');
  }

  if (opportunity.status === 'Expired' || isDeadlineExpired(opportunity.deadline)) {
    res.status(400);
    throw new Error('Expired opportunities cannot be bookmarked.');
  }

  const existing = await Bookmark.findOne({
    user: req.user._id,
    opportunity: opportunity._id,
  });

  if (existing) {
    res.status(409);
    throw new Error('This opportunity is already bookmarked.');
  }

  const bookmark = await Bookmark.create({
    user: req.user._id,
    opportunity: opportunity._id,
  });

  res.status(201).json({
    success: true,
    message: 'Opportunity bookmarked successfully.',
    bookmark: {
      _id: bookmark._id,
      opportunity: opportunity.toJSON(),
      createdAt: bookmark.createdAt,
    },
  });
});

/**
 * @desc    Remove a bookmark belonging to the authenticated student
 * @route   DELETE /api/bookmarks/:opportunityId
 * @access  Student
 */
export const removeBookmark = asyncHandler(async (req, res) => {
  const { opportunityId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(opportunityId)) {
    res.status(400);
    throw new Error('Invalid opportunity identifier.');
  }

  const deleted = await Bookmark.findOneAndDelete({
    user: req.user._id,
    opportunity: opportunityId,
  });

  if (!deleted) {
    res.status(404);
    throw new Error('Bookmark not found.');
  }

  res.status(200).json({
    success: true,
    message: 'Bookmark removed successfully.',
    opportunityId,
  });
});

/**
 * @desc    List all bookmarks owned by the authenticated student
 * @route   GET /api/bookmarks
 * @access  Student
 */
export const getMyBookmarks = asyncHandler(async (req, res) => {
  await markExpiredOpportunities();

  const rawBookmarks = await Bookmark.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .populate('opportunity')
    .lean();

  const staleBookmarkIds = [];
  const bookmarks = [];

  for (const entry of rawBookmarks) {
    if (!entry.opportunity) {
      staleBookmarkIds.push(entry._id);
      continue;
    }

    const opp = entry.opportunity;
    const isExpired = opp.status === 'Expired' || isDeadlineExpired(opp.deadline);

    bookmarks.push({
      _id: entry._id,
      createdAt: entry.createdAt,
      opportunity: {
        ...opp,
        status: isExpired ? 'Expired' : 'Active',
        isExpired,
        isBookmarked: true,
      },
    });
  }

  // Clean up any orphaned bookmark rows referencing deleted opportunities
  if (staleBookmarkIds.length > 0) {
    await Bookmark.deleteMany({ _id: { $in: staleBookmarkIds }, user: req.user._id });
  }

  res.status(200).json({
    success: true,
    count: bookmarks.length,
    bookmarks,
  });
});
