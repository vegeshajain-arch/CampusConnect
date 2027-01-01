import mongoose from 'mongoose';
import Opportunity, { OPPORTUNITY_CATEGORIES } from '../models/Opportunity.js';
import Bookmark from '../models/Bookmark.js';
import User from '../models/User.js';
import Event from '../models/Event.js';
import EventRegistration from '../models/EventRegistration.js';
import Announcement from '../models/Announcement.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  escapeRegex,
  validateOpportunityPayload,
  validateOpportunityQuery,
} from '../utils/opportunityValidators.js';
import { isDeadlineExpired, markExpiredOpportunities } from '../services/expiryService.js';
import { computeEventStatus } from '../utils/eventStatus.js';

const formatOpportunity = (doc, bookmarkedSet = null) => {
  const obj = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
  delete obj.__v;
  const expired = obj.status === 'Expired' || isDeadlineExpired(obj.deadline);
  return {
    ...obj,
    status: expired ? 'Expired' : 'Active',
    isExpired: expired,
    ...(bookmarkedSet && { isBookmarked: bookmarkedSet.has(obj._id.toString()) }),
  };
};

/**
 * @desc    List opportunities with MongoDB search, filtering, sorting & pagination
 * @route   GET /api/opportunities
 * @access  Private (Student sees Active only; Admin can filter Active/Expired/all)
 */
export const listOpportunities = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const { isValid, errors, params } = validateOpportunityQuery(req.query, { isAdmin });

  if (!isValid) {
    res.status(400);
    throw new Error(errors.join(' '));
  }

  // Keep deadline-based statuses up to date without deleting records
  await markExpiredOpportunities();

  const filter = {};
  const now = new Date();

  if (params.status === 'Active') {
    filter.status = 'Active';
    filter.deadline = { $gte: now };
  } else if (params.status === 'Expired') {
    filter.$or = [{ status: 'Expired' }, { deadline: { $lt: now } }];
  }

  if (params.categories.length > 0) {
    filter.category = { $in: params.categories };
  }

  if (params.modes.length > 0) {
    filter.mode = { $in: params.modes };
  }

  if (params.location) {
    filter.location = { $regex: escapeRegex(params.location), $options: 'i' };
  }

  if (params.search) {
    const safeSearch = escapeRegex(params.search);
    const searchClause = [
      { title: { $regex: safeSearch, $options: 'i' } },
      { organisation: { $regex: safeSearch, $options: 'i' } },
    ];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchClause }];
      delete filter.$or;
    } else {
      filter.$or = searchClause;
    }
  }

  const sortOrder =
    params.sort === 'deadline' ? { deadline: 1, createdAt: -1 } : { createdAt: -1 };

  const skip = (params.page - 1) * params.limit;

  const [opportunities, total] = await Promise.all([
    Opportunity.find(filter).sort(sortOrder).skip(skip).limit(params.limit).lean(),
    Opportunity.countDocuments(filter),
  ]);

  let bookmarkedSet = null;
  if (req.user.role === 'student' && opportunities.length > 0) {
    const ids = opportunities.map((item) => item._id);
    const bookmarks = await Bookmark.find({
      user: req.user._id,
      opportunity: { $in: ids },
    })
      .select('opportunity')
      .lean();
    bookmarkedSet = new Set(bookmarks.map((b) => b.opportunity.toString()));
  }

  const totalPages = Math.ceil(total / params.limit) || 1;

  res.status(200).json({
    success: true,
    opportunities: opportunities.map((item) => formatOpportunity(item, bookmarkedSet)),
    pagination: {
      page: params.page,
      limit: params.limit,
      total,
      totalPages,
      hasNextPage: params.page < totalPages,
      hasPrevPage: params.page > 1,
    },
  });
});

/**
 * @desc    Get single opportunity details (preserves expired records with status)
 * @route   GET /api/opportunities/:id
 * @access  Private
 */
export const getOpportunityById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400);
    throw new Error('Invalid opportunity identifier.');
  }

  await markExpiredOpportunities();

  const opportunity = await Opportunity.findById(id).lean();
  if (!opportunity) {
    res.status(404);
    throw new Error('Opportunity not found.');
  }

  let isBookmarked = false;
  if (req.user.role === 'student') {
    const existingBookmark = await Bookmark.exists({
      user: req.user._id,
      opportunity: opportunity._id,
    });
    isBookmarked = Boolean(existingBookmark);
  }

  res.status(200).json({
    success: true,
    opportunity: {
      ...formatOpportunity(opportunity),
      isBookmarked,
    },
  });
});

/**
 * @desc    Create a new opportunity (admin only)
 * @route   POST /api/opportunities
 * @access  Admin
 */
export const createOpportunity = asyncHandler(async (req, res) => {
  const { isValid, errors, data } = validateOpportunityPayload(req.body, { isUpdate: false });
  if (!isValid) {
    res.status(400);
    throw new Error(errors.join(' '));
  }

  const sourceName = data.sourceName || 'CampusConnect Admin';
  const externalId = data.externalId || null;

  if (externalId) {
    const duplicate = await Opportunity.findOne({ sourceName, externalId }).lean();
    if (duplicate) {
      res.status(409);
      throw new Error(
        `An opportunity with source "${sourceName}" and externalId "${externalId}" already exists.`
      );
    }
  }

  const opportunity = await Opportunity.create({
    ...data,
    sourceName,
    externalId,
    status: data.status || (isDeadlineExpired(data.deadline) ? 'Expired' : 'Active'),
    lastVerifiedAt: data.lastVerifiedAt || new Date(),
    createdBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: 'Opportunity created successfully.',
    opportunity: formatOpportunity(opportunity),
  });
});

/**
 * @desc    Update an opportunity (admin only)
 * @route   PUT /api/opportunities/:id
 * @access  Admin
 */
export const updateOpportunity = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400);
    throw new Error('Invalid opportunity identifier.');
  }

  const existing = await Opportunity.findById(id);
  if (!existing) {
    res.status(404);
    throw new Error('Opportunity not found.');
  }

  const { isValid, errors, data } = validateOpportunityPayload(req.body, { isUpdate: true });
  if (!isValid) {
    res.status(400);
    throw new Error(errors.join(' '));
  }

  if (Object.keys(data).length === 0) {
    res.status(400);
    throw new Error('No valid fields provided to update.');
  }

  const nextSourceName = data.sourceName !== undefined ? data.sourceName : existing.sourceName;
  const nextExternalId = data.externalId !== undefined ? data.externalId : existing.externalId;

  if (nextExternalId) {
    const duplicate = await Opportunity.findOne({
      _id: { $ne: existing._id },
      sourceName: nextSourceName,
      externalId: nextExternalId,
    }).lean();
    if (duplicate) {
      res.status(409);
      throw new Error(
        `Another opportunity with source "${nextSourceName}" and externalId "${nextExternalId}" already exists.`
      );
    }
  }

  const nextDeadline = data.deadline || existing.deadline;
  const nextStatus = data.status || existing.status;

  if (nextStatus === 'Active' && isDeadlineExpired(nextDeadline)) {
    res.status(400);
    throw new Error('Cannot keep an opportunity Active with a past deadline. Update the deadline or set status to Expired.');
  }

  Object.assign(existing, {
    ...data,
    lastVerifiedAt: data.lastVerifiedAt || new Date(),
    // Protect admin customizations from being overwritten by Brabble re-sync
    isManuallyEdited: existing.externalId ? true : existing.isManuallyEdited,
  });

  await existing.save();

  res.status(200).json({
    success: true,
    message: 'Opportunity updated successfully.',
    opportunity: formatOpportunity(existing),
  });
});

/**
 * @desc    Change opportunity status (Active/Expired) (admin only)
 * @route   PATCH /api/opportunities/:id/status
 * @access  Admin
 */
export const updateOpportunityStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const nextStatus = typeof req.body?.status === 'string' ? req.body.status.trim() : '';

  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400);
    throw new Error('Invalid opportunity identifier.');
  }
  if (!['Active', 'Expired'].includes(nextStatus)) {
    res.status(400);
    throw new Error('Status must be Active or Expired.');
  }

  const opportunity = await Opportunity.findById(id);
  if (!opportunity) {
    res.status(404);
    throw new Error('Opportunity not found.');
  }

  if (nextStatus === 'Active' && isDeadlineExpired(opportunity.deadline)) {
    res.status(400);
    throw new Error('Cannot reactivate an opportunity whose deadline has already passed.');
  }

  opportunity.status = nextStatus;
  opportunity.lastVerifiedAt = new Date();
  if (opportunity.externalId) {
    opportunity.isManuallyEdited = true;
  }
  await opportunity.save();

  res.status(200).json({
    success: true,
    message: `Opportunity status updated to ${nextStatus}.`,
    opportunity: formatOpportunity(opportunity),
  });
});

/**
 * @desc    Delete an opportunity and clean up referencing bookmarks (admin only)
 * @route   DELETE /api/opportunities/:id
 * @access  Admin
 */
export const deleteOpportunity = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400);
    throw new Error('Invalid opportunity identifier.');
  }

  const deleted = await Opportunity.findByIdAndDelete(id);
  if (!deleted) {
    res.status(404);
    throw new Error('Opportunity not found.');
  }

  // Clean up orphaned bookmarks referencing the deleted opportunity
  await Bookmark.deleteMany({ opportunity: deleted._id });

  res.status(200).json({
    success: true,
    message: 'Opportunity deleted successfully.',
    id: deleted._id,
  });
});

/**
 * @desc    Student dashboard summary backed by MongoDB
 * @route   GET /api/opportunities/dashboard/student
 * @access  Student
 */
export const getStudentDashboardData = asyncHandler(async (req, res) => {
  await markExpiredOpportunities();
  const now = new Date();
  const activeFilter = { status: 'Active', deadline: { $gte: now } };

  const [
    activeOpportunitiesCount,
    studentBookmarks,
    recentOpportunities,
    upcomingDeadlines,
    categoryAgg,
    allNonCancelledEvents,
    registeredEventsCount,
    latestAnnouncements,
  ] = await Promise.all([
    Opportunity.countDocuments(activeFilter),
    Bookmark.find({ user: req.user._id }).select('opportunity').lean(),
    Opportunity.find(activeFilter).sort({ createdAt: -1 }).limit(5).lean(),
    Opportunity.find(activeFilter).sort({ deadline: 1 }).limit(5).lean(),
    Opportunity.aggregate([
      { $match: activeFilter },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
    Event.find({ status: { $ne: 'Cancelled' } }).sort({ eventDate: 1 }).lean(),
    EventRegistration.countDocuments({ student: req.user._id, registrationStatus: 'Registered' }),
    Announcement.find({ expiryDate: { $gte: now } }).sort({ createdAt: -1 }).limit(4).lean(),
  ]);

  const upcomingAll = allNonCancelledEvents
    .map((ev) => ({ ...ev, status: computeEventStatus(ev, now) }))
    .filter((ev) => ev.status === 'Upcoming');

  const upcomingEventsCount = upcomingAll.length;
  const upcomingEvents = upcomingAll.slice(0, 3);
  const campusWorkshopsCount = upcomingAll.filter(
    (ev) => ev.category === 'Workshop' && new Date(ev.registrationDeadline).getTime() >= now.getTime()
  ).length;

  const validBookmarkIds = studentBookmarks.map((b) => b.opportunity);
  const existingBookmarkedOpportunities =
    validBookmarkIds.length > 0
      ? await Opportunity.countDocuments({ _id: { $in: validBookmarkIds } })
      : 0;

  const bookmarkedSet = new Set(validBookmarkIds.map((id) => id.toString()));

  const categoryMap = new Map(categoryAgg.map((entry) => [entry._id, entry.count]));
  const categories = OPPORTUNITY_CATEGORIES.map((category) => {
    const opportunityCount = categoryMap.get(category) || 0;
    const workshopExtra = category === 'Workshops' ? campusWorkshopsCount : 0;
    return {
      category,
      count: opportunityCount + workshopExtra,
      opportunityCount,
      campusEventCount: workshopExtra,
    };
  });

  res.status(200).json({
    success: true,
    stats: {
      activeOpportunities: activeOpportunitiesCount,
      campusWorkshopsCount,
      totalDiscoverable: activeOpportunitiesCount + campusWorkshopsCount,
      bookmarkedCount: existingBookmarkedOpportunities,
      upcomingEvents: upcomingEventsCount,
      registeredEvents: registeredEventsCount,
    },
    recentOpportunities: recentOpportunities.map((item) => formatOpportunity(item, bookmarkedSet)),
    upcomingDeadlines: upcomingDeadlines.map((item) => formatOpportunity(item, bookmarkedSet)),
    upcomingEvents,
    latestAnnouncements,
    categories,
  });
});

/**
 * @desc    Admin dashboard statistics backed by MongoDB
 * @route   GET /api/admin/stats
 * @access  Admin
 */
export const getAdminDashboardStats = asyncHandler(async (_req, res) => {
  await markExpiredOpportunities();
  const now = new Date();

  const [
    totalStudents,
    totalOpportunities,
    activeOpportunities,
    expiredOpportunities,
    categoryAgg,
    recentOpportunities,
    totalEvents,
    nonCancelledEventsForAdmin,
    totalRegistrations,
    totalAnnouncements,
    activeAnnouncements,
  ] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    Opportunity.countDocuments({}),
    Opportunity.countDocuments({ status: 'Active', deadline: { $gte: now } }),
    Opportunity.countDocuments({
      $or: [{ status: 'Expired' }, { deadline: { $lt: now } }],
    }),
    Opportunity.aggregate([
      {
        $group: {
          _id: '$category',
          total: { $sum: 1 },
          active: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$status', 'Active'] }, { $gte: ['$deadline', now] }] },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    Opportunity.find({}).sort({ createdAt: -1 }).limit(5).lean(),
    Event.countDocuments({}),
    Event.find({ status: { $ne: 'Cancelled' } }).select('status eventDate startTime endTime').lean(),
    EventRegistration.countDocuments({ registrationStatus: 'Registered' }),
    Announcement.countDocuments({}),
    Announcement.countDocuments({ expiryDate: { $gte: now } }),
  ]);

  const upcomingEvents = nonCancelledEventsForAdmin.filter(
    (ev) => computeEventStatus(ev, now) === 'Upcoming'
  ).length;

  const categoryMap = new Map(categoryAgg.map((entry) => [entry._id, entry]));
  const categoryDistribution = OPPORTUNITY_CATEGORIES.map((category) => {
    const row = categoryMap.get(category);
    return {
      category,
      name: category.split(' ')[0],
      total: row?.total || 0,
      active: row?.active || 0,
      expired: (row?.total || 0) - (row?.active || 0),
    };
  });

  res.status(200).json({
    success: true,
    stats: {
      totalStudents,
      totalOpportunities,
      activeOpportunities,
      expiredOpportunities,
      totalEvents,
      upcomingEvents,
      totalRegistrations,
      totalAnnouncements,
      activeAnnouncements,
    },
    categoryDistribution,
    recentOpportunities: recentOpportunities.map((item) => formatOpportunity(item)),
  });
});
