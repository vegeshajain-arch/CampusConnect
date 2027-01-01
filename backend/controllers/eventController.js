import mongoose from 'mongoose';
import Event, { EVENT_CATEGORIES, EVENT_STATUSES } from '../models/Event.js';
import EventRegistration from '../models/EventRegistration.js';
import asyncHandler from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/opportunityValidators.js';
import { validateEventPayload } from '../utils/eventValidators.js';
import { computeEventStatus } from '../utils/eventStatus.js';
import {
  deleteEventImage,
  isCloudinaryConfigured,
  uploadEventImage,
} from '../services/cloudinaryService.js';

const enrichEvent = (doc, registeredCount = 0, studentRegistration = null, now = new Date()) => {
  const obj = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
  delete obj.__v;

  const computedStatus = computeEventStatus(obj, now);
  const deadlinePassed = new Date(obj.registrationDeadline).getTime() < now.getTime();
  const isFull = registeredCount >= obj.maxParticipants;
  const spotsLeft = Math.max(0, obj.maxParticipants - registeredCount);
  const isRegistrationOpen =
    computedStatus === 'Upcoming' && !deadlinePassed && !isFull;

  return {
    ...obj,
    status: computedStatus,
    registeredCount,
    spotsLeft,
    isFull,
    deadlinePassed,
    isRegistrationOpen,
    ...(studentRegistration !== null && {
      isRegistered: studentRegistration?.registrationStatus === 'Registered',
      registrationStatus: studentRegistration?.registrationStatus || null,
    }),
  };
};

/**
 * @desc    List college events with live participant counts and student registration state
 * @route   GET /api/events
 * @access  Private
 */
export const listEvents = asyncHandler(async (req, res) => {
  const filter = {};
  const statusQuery = typeof req.query.status === 'string' ? req.query.status.trim() : '';
  const categoryQuery = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const searchQuery = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '';

  if (statusQuery && statusQuery !== 'all') {
    if (!EVENT_STATUSES.includes(statusQuery)) {
      res.status(400);
      throw new Error(`Invalid status filter. Must be one of: ${EVENT_STATUSES.join(', ')}.`);
    }
    // Status is computed dynamically from eventDate/startTime/endTime below,
    // except Cancelled which is an explicit persisted flag.
    if (statusQuery === 'Cancelled') {
      filter.status = 'Cancelled';
    }
  }

  if (categoryQuery) {
    if (!EVENT_CATEGORIES.includes(categoryQuery)) {
      res.status(400);
      throw new Error(`Invalid category filter. Must be one of: ${EVENT_CATEGORIES.join(', ')}.`);
    }
    filter.category = categoryQuery;
  }

  if (searchQuery) {
    const safe = escapeRegex(searchQuery);
    filter.$or = [
      { title: { $regex: safe, $options: 'i' } },
      { venue: { $regex: safe, $options: 'i' } },
      { organizer: { $regex: safe, $options: 'i' } },
    ];
  }

  const sortOrder =
    statusQuery === 'Completed' || statusQuery === 'Cancelled'
      ? { eventDate: -1 }
      : { eventDate: 1, createdAt: -1 };

  const events = await Event.find(filter).sort(sortOrder).lean();
  const eventIds = events.map((e) => e._id);

  const [countAgg, studentRegs] = await Promise.all([
    eventIds.length > 0
      ? EventRegistration.aggregate([
          { $match: { event: { $in: eventIds }, registrationStatus: 'Registered' } },
          { $group: { _id: '$event', count: { $sum: 1 } } },
        ])
      : [],
    req.user.role === 'student' && eventIds.length > 0
      ? EventRegistration.find({ event: { $in: eventIds }, student: req.user._id }).lean()
      : [],
  ]);

  const countMap = new Map(countAgg.map((entry) => [entry._id.toString(), entry.count]));
  const studentRegMap = new Map(studentRegs.map((reg) => [reg.event.toString(), reg]));

  const now = new Date();
  let enriched = events.map((event) =>
    enrichEvent(
      event,
      countMap.get(event._id.toString()) || 0,
      req.user.role === 'student' ? studentRegMap.get(event._id.toString()) || undefined : null,
      now
    )
  );

  if (statusQuery && statusQuery !== 'all') {
    enriched = enriched.filter((event) => event.status === statusQuery);
  }

  res.status(200).json({
    success: true,
    count: enriched.length,
    events: enriched,
  });
});

/**
 * @desc    List events the authenticated student is registered for
 * @route   GET /api/events/registered
 * @access  Student
 */
export const getRegisteredEvents = asyncHandler(async (req, res) => {
  const registrations = await EventRegistration.find({
    student: req.user._id,
    registrationStatus: 'Registered',
  })
    .sort({ registeredAt: -1 })
    .populate('event')
    .lean();

  const validRegs = [];
  const staleIds = [];

  for (const reg of registrations) {
    if (!reg.event) {
      staleIds.push(reg._id);
      continue;
    }
    validRegs.push(reg);
  }

  if (staleIds.length > 0) {
    await EventRegistration.deleteMany({ _id: { $in: staleIds }, student: req.user._id });
  }

  const eventIds = validRegs.map((r) => r.event._id);
  const countAgg =
    eventIds.length > 0
      ? await EventRegistration.aggregate([
          { $match: { event: { $in: eventIds }, registrationStatus: 'Registered' } },
          { $group: { _id: '$event', count: { $sum: 1 } } },
        ])
      : [];
  const countMap = new Map(countAgg.map((entry) => [entry._id.toString(), entry.count]));

  res.status(200).json({
    success: true,
    count: validRegs.length,
    registrations: validRegs.map((reg) => ({
      _id: reg._id,
      registrationStatus: reg.registrationStatus,
      registeredAt: reg.registeredAt,
      event: enrichEvent(
        reg.event,
        countMap.get(reg.event._id.toString()) || 0,
        reg
      ),
    })),
  });
});

/**
 * @desc    Get single event details with participant availability
 * @route   GET /api/events/:id
 * @access  Private
 */
export const getEventById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400);
    throw new Error('Invalid event identifier.');
  }

  const event = await Event.findById(id).lean();
  if (!event) {
    res.status(404);
    throw new Error('Event not found.');
  }

  const [registeredCount, studentReg] = await Promise.all([
    EventRegistration.countDocuments({ event: event._id, registrationStatus: 'Registered' }),
    req.user.role === 'student'
      ? EventRegistration.findOne({ event: event._id, student: req.user._id }).lean()
      : null,
  ]);

  res.status(200).json({
    success: true,
    event: enrichEvent(
      event,
      registeredCount,
      req.user.role === 'student' ? studentReg || undefined : null
    ),
  });
});

/**
 * @desc    Register authenticated student for an event
 * @route   POST /api/events/:id/register
 * @access  Student
 */
export const registerForEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400);
    throw new Error('Invalid event identifier.');
  }

  const event = await Event.findById(id).select(
    'status eventDate startTime endTime registrationDeadline maxParticipants registeredCount'
  );
  if (!event) {
    res.status(404);
    throw new Error('Event not found.');
  }

  const effectiveStatus = computeEventStatus(event);
  if (effectiveStatus === 'Cancelled') {
    res.status(400);
    throw new Error('Registration is unavailable because this event has been cancelled.');
  }

  if (effectiveStatus === 'Completed') {
    res.status(400);
    throw new Error('Registration is closed because this event has already completed.');
  }

  if (effectiveStatus === 'Ongoing') {
    res.status(400);
    throw new Error('Registration is closed because this event is currently ongoing.');
  }

  if (new Date(event.registrationDeadline).getTime() < Date.now()) {
    res.status(400);
    throw new Error('The registration deadline for this event has passed.');
  }

  // Backward compatibility: initialise registeredCount for legacy events if missing
  if (event.registeredCount === undefined || event.registeredCount === null) {
    const actualCount = await EventRegistration.countDocuments({
      event: event._id,
      registrationStatus: 'Registered',
    });
    await Event.updateOne(
      { _id: event._id, registeredCount: { $exists: false } },
      { $set: { registeredCount: actualCount } }
    );
  }

  const existing = await EventRegistration.findOne({
    event: event._id,
    student: req.user._id,
  }).lean();

  if (existing && existing.registrationStatus === 'Registered') {
    res.status(409);
    throw new Error('You are already registered for this event.');
  }

  // Atomically reserve a single seat (enforces status, deadline, and maxParticipants)
  const reservedEvent = await Event.findOneAndUpdate(
    {
      _id: event._id,
      status: 'Upcoming',
      registrationDeadline: { $gte: new Date() },
      $expr: { $lt: [{ $ifNull: ['$registeredCount', 0] }, '$maxParticipants'] },
    },
    { $inc: { registeredCount: 1 } },
    { new: true }
  );

  if (!reservedEvent) {
    const latestEvent = await Event.findById(event._id).select('status registrationDeadline maxParticipants registeredCount').lean();
    if (!latestEvent) {
      res.status(404);
      throw new Error('Event not found.');
    }
    if (latestEvent.status === 'Cancelled') {
      res.status(400);
      throw new Error('Registration is unavailable because this event has been cancelled.');
    }
    if (latestEvent.status === 'Completed') {
      res.status(400);
      throw new Error('Registration is closed because this event has already completed.');
    }
    if (new Date(latestEvent.registrationDeadline).getTime() < Date.now()) {
      res.status(400);
      throw new Error('The registration deadline for this event has passed.');
    }
    res.status(400);
    throw new Error('This event has reached its maximum participant capacity.');
  }

  const releaseSeat = async () => {
    await Event.updateOne(
      { _id: event._id, registeredCount: { $gt: 0 } },
      { $inc: { registeredCount: -1 } }
    );
  };

  let registration;
  try {
    if (existing && existing.registrationStatus === 'Cancelled') {
      registration = await EventRegistration.findOneAndUpdate(
        {
          event: event._id,
          student: req.user._id,
          registrationStatus: 'Cancelled',
        },
        {
          $set: {
            registrationStatus: 'Registered',
            registeredAt: new Date(),
          },
        },
        { new: true }
      );

      if (!registration) {
        await releaseSeat();
        res.status(409);
        throw new Error('You are already registered for this event.');
      }
    } else {
      registration = await EventRegistration.create({
        event: event._id,
        student: req.user._id,
        registrationStatus: 'Registered',
        registeredAt: new Date(),
      });
    }
  } catch (err) {
    // Only release if we didn't already release in the Cancelled branch above
    if (err.message !== 'You are already registered for this event.') {
      await releaseSeat();
    }
    if (err.code === 11000) {
      res.status(409);
      throw new Error('You are already registered for this event.');
    }
    throw err;
  }

  res.status(201).json({
    success: true,
    message: 'Successfully registered for the event.',
    registration,
    registeredCount: reservedEvent.registeredCount,
    spotsLeft: Math.max(0, reservedEvent.maxParticipants - reservedEvent.registeredCount),
  });
});

/**
 * @desc    Cancel authenticated student's registration for an event
 * @route   DELETE /api/events/:id/register
 * @access  Student
 */
export const cancelEventRegistration = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400);
    throw new Error('Invalid event identifier.');
  }

  // Atomic transition prevents double-releasing a seat on simultaneous cancel requests
  const registration = await EventRegistration.findOneAndUpdate(
    {
      event: id,
      student: req.user._id,
      registrationStatus: 'Registered',
    },
    { $set: { registrationStatus: 'Cancelled' } },
    { new: true }
  );

  if (!registration) {
    res.status(404);
    throw new Error('Active registration not found for this event.');
  }

  await Event.updateOne(
    { _id: id, registeredCount: { $gt: 0 } },
    { $inc: { registeredCount: -1 } }
  );

  res.status(200).json({
    success: true,
    message: 'Event registration cancelled successfully.',
    eventId: id,
  });
});

/**
 * @desc    Create a new college event (admin only)
 * @route   POST /api/events
 * @access  Admin
 */
export const createEvent = asyncHandler(async (req, res) => {
  const { isValid, errors, data } = validateEventPayload(req.body, { isUpdate: false });
  if (!isValid) {
    res.status(400);
    throw new Error(errors.join(' '));
  }

  const event = await Event.create({
    ...data,
    createdBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: 'Event created successfully.',
    event: enrichEvent(event, 0, null),
  });
});

/**
 * @desc    Update an existing college event (admin only)
 * @route   PUT /api/events/:id
 * @access  Admin
 */
export const updateEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400);
    throw new Error('Invalid event identifier.');
  }

  const event = await Event.findById(id);
  if (!event) {
    res.status(404);
    throw new Error('Event not found.');
  }

  const { isValid, errors, data } = validateEventPayload(req.body, {
    isUpdate: true,
    existingEventDate: event.eventDate,
  });
  if (!isValid) {
    res.status(400);
    throw new Error(errors.join(' '));
  }

  if (Object.keys(data).length === 0) {
    res.status(400);
    throw new Error('No valid fields provided to update.');
  }

  const nextEventDate = data.eventDate || event.eventDate;
  const nextDeadline = data.registrationDeadline || event.registrationDeadline;
  if (new Date(nextDeadline).getTime() > new Date(nextEventDate).getTime()) {
    res.status(400);
    throw new Error('Registration deadline cannot be after the event date.');
  }

  const activeCount = await EventRegistration.countDocuments({
    event: event._id,
    registrationStatus: 'Registered',
  });

  if (data.maxParticipants !== undefined && data.maxParticipants < activeCount) {
    res.status(400);
    throw new Error(
      `Maximum participants cannot be less than the ${activeCount} currently registered student(s).`
    );
  }

  const previousPublicId = event.imagePublicId;
  const imageChanged = data.image !== undefined && data.image !== event.image;

  // Clear metadata when image is removed
  if (data.image === '') {
    data.imagePublicId = '';
    data.imageMeta = {
      format: '',
      width: null,
      height: null,
      bytes: null,
      originalName: '',
    };
  }

  // Keep denormalized counter synchronized with authoritative registrations count
  data.registeredCount = activeCount;

  Object.assign(event, data);
  await event.save();

  // Delete replaced image ONLY after DB save succeeds and ONLY if no other event references it
  if (imageChanged && previousPublicId && previousPublicId !== event.imagePublicId) {
    const stillReferenced = await Event.exists({
      _id: { $ne: event._id },
      imagePublicId: previousPublicId,
    });
    if (!stillReferenced) {
      await deleteEventImage(previousPublicId);
    }
  }

  res.status(200).json({
    success: true,
    message: 'Event updated successfully.',
    event: enrichEvent(event, activeCount, null),
  });
});

/**
 * @desc    Delete an event and clean up its registrations (admin only)
 * @route   DELETE /api/events/:id
 * @access  Admin
 */
export const deleteEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400);
    throw new Error('Invalid event identifier.');
  }

  const deleted = await Event.findByIdAndDelete(id);
  if (!deleted) {
    res.status(404);
    throw new Error('Event not found.');
  }

  await EventRegistration.deleteMany({ event: deleted._id });

  // Never delete Cloudinary image if another event still references the same public_id
  if (deleted.imagePublicId) {
    const stillReferenced = await Event.exists({
      _id: { $ne: deleted._id },
      imagePublicId: deleted.imagePublicId,
    });
    if (!stillReferenced) {
      await deleteEventImage(deleted.imagePublicId);
    }
  }

  res.status(200).json({
    success: true,
    message: 'Event deleted successfully.',
    id: deleted._id,
  });
});

/**
 * @desc    Check whether cloud image upload storage is configured
 * @route   GET /api/events/upload-status
 * @access  Admin
 */
export const getImageUploadStatus = asyncHandler(async (_req, res) => {
  res.status(200).json({
    success: true,
    configured: isCloudinaryConfigured(),
    provider: 'cloudinary',
    maxSizeBytes: 5 * 1024 * 1024,
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp'],
  });
});

/**
 * @desc    Upload an event banner image to Cloudinary (admin only)
 * @route   POST /api/events/upload-image
 * @access  Admin
 */
export const uploadEventImageHandler = asyncHandler(async (req, res) => {
  if (!req.file || !req.file.buffer) {
    res.status(400);
    throw new Error('Please select an image file to upload.');
  }

  try {
    const uploaded = await uploadEventImage(req.file.buffer, {
      mimetype: req.file.mimetype,
      originalname: req.file.originalname,
    });

    res.status(201).json({
      success: true,
      message: 'Image uploaded successfully.',
      ...uploaded,
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    throw error;
  }
});

/**
 * @desc    Cleanup a newly uploaded Cloudinary image if the event DB save failed
 * @route   DELETE /api/events/upload-image
 * @access  Admin
 */
export const cleanupEventImageHandler = asyncHandler(async (req, res) => {
  const publicId = typeof req.body?.publicId === 'string' ? req.body.publicId.trim() : '';
  if (!publicId) {
    res.status(400);
    throw new Error('publicId is required.');
  }

  // Never delete an image still referenced by any event in MongoDB
  const stillReferenced = await Event.exists({ imagePublicId: publicId });
  if (stillReferenced) {
    return res.status(200).json({
      success: true,
      deleted: false,
      skipped: true,
      reason: 'still_referenced',
    });
  }

  const result = await deleteEventImage(publicId);
  return res.status(200).json({
    success: true,
    ...result,
  });
});

/**
 * @desc    View all registrations for an event (admin only)
 * @route   GET /api/events/:id/registrations
 * @access  Admin
 */
export const getEventRegistrations = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400);
    throw new Error('Invalid event identifier.');
  }

  const event = await Event.findById(id).lean();
  if (!event) {
    res.status(404);
    throw new Error('Event not found.');
  }

  const registrations = await EventRegistration.find({ event: event._id })
    .sort({ registeredAt: -1 })
    .populate('student', 'name email college course branch graduationYear currentYearOfStudy')
    .lean();

  const activeCount = registrations.filter((r) => r.registrationStatus === 'Registered').length;

  res.status(200).json({
    success: true,
    event: enrichEvent(event, activeCount, null),
    summary: {
      totalRecords: registrations.length,
      registeredCount: activeCount,
      cancelledCount: registrations.length - activeCount,
      spotsLeft: Math.max(0, event.maxParticipants - activeCount),
    },
    registrations,
  });
});
