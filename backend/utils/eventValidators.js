import { EVENT_CATEGORIES, EVENT_STATUSES } from '../models/Event.js';
import {
  ANNOUNCEMENT_CATEGORIES,
  ANNOUNCEMENT_PRIORITIES,
} from '../models/Announcement.js';
import { isValidHttpUrl } from './opportunityValidators.js';
import { isPastEventDate, toEventDateKey } from './eventStatus.js';

const normalizeString = (value) => (typeof value === 'string' ? value.trim() : '');

export const validateEventPayload = (
  body = {},
  { isUpdate = false, existingEventDate = null, now = new Date() } = {}
) => {
  const errors = [];
  const data = {};
  const shouldCheck = (field) => !isUpdate || body[field] !== undefined;

  if (shouldCheck('title')) {
    const title = normalizeString(body.title);
    if (!title) errors.push('Event title is required.');
    else if (title.length > 180) errors.push('Title cannot exceed 180 characters.');
    else data.title = title;
  }

  if (shouldCheck('description')) {
    const description = normalizeString(body.description);
    if (!description) errors.push('Event description is required.');
    else if (description.length > 5000) errors.push('Description cannot exceed 5000 characters.');
    else data.description = description;
  }

  if (shouldCheck('category')) {
    const category = normalizeString(body.category);
    if (!EVENT_CATEGORIES.includes(category)) {
      errors.push(`Category must be one of: ${EVENT_CATEGORIES.join(', ')}.`);
    } else {
      data.category = category;
    }
  }

  if (shouldCheck('image')) {
    const image = normalizeString(body.image);
    if (image && !isValidHttpUrl(image)) {
      errors.push('Event image must be a valid http:// or https:// URL.');
    } else {
      data.image = image;
    }
  }

  if (body.imagePublicId !== undefined) {
    data.imagePublicId = normalizeString(body.imagePublicId).slice(0, 200);
  }

  if (body.imageMeta !== undefined && body.imageMeta && typeof body.imageMeta === 'object') {
    data.imageMeta = {
      format: normalizeString(body.imageMeta.format).slice(0, 20),
      width: Number.isFinite(Number(body.imageMeta.width)) ? Number(body.imageMeta.width) : null,
      height: Number.isFinite(Number(body.imageMeta.height)) ? Number(body.imageMeta.height) : null,
      bytes: Number.isFinite(Number(body.imageMeta.bytes)) ? Number(body.imageMeta.bytes) : null,
      originalName: normalizeString(body.imageMeta.originalName).slice(0, 160),
    };
  }

  if (shouldCheck('venue')) {
    const venue = normalizeString(body.venue);
    if (!venue) errors.push('Event venue is required.');
    else if (venue.length > 180) errors.push('Venue cannot exceed 180 characters.');
    else data.venue = venue;
  }

  if (shouldCheck('organizer')) {
    const organizer = normalizeString(body.organizer);
    if (!organizer) errors.push('Organizer name is required.');
    else if (organizer.length > 140) errors.push('Organizer cannot exceed 140 characters.');
    else data.organizer = organizer;
  }

  if (shouldCheck('startTime')) {
    const startTime = normalizeString(body.startTime);
    if (!startTime) errors.push('Start time is required.');
    else data.startTime = startTime;
  }

  if (shouldCheck('endTime')) {
    const endTime = normalizeString(body.endTime);
    if (!endTime) errors.push('End time is required.');
    else data.endTime = endTime;
  }

  if (shouldCheck('eventDate')) {
    const parsed = new Date(body.eventDate);
    if (!body.eventDate || Number.isNaN(parsed.getTime())) {
      errors.push('A valid event date is required.');
    } else {
      data.eventDate = parsed;
      const dateChanged =
        !isUpdate ||
        !existingEventDate ||
        toEventDateKey(parsed) !== toEventDateKey(existingEventDate);

      if (dateChanged && isPastEventDate(parsed, now)) {
        errors.push('Event date cannot be in the past.');
      }
    }
  }

  if (shouldCheck('registrationDeadline')) {
    const parsed = new Date(body.registrationDeadline);
    if (!body.registrationDeadline || Number.isNaN(parsed.getTime())) {
      errors.push('A valid registration deadline is required.');
    } else {
      data.registrationDeadline = parsed;
    }
  }

  if (shouldCheck('maxParticipants')) {
    const num = Number(body.maxParticipants);
    if (!Number.isInteger(num) || num < 1 || num > 100000) {
      errors.push('Maximum participants must be an integer between 1 and 100,000.');
    } else {
      data.maxParticipants = num;
    }
  }

  if (shouldCheck('status')) {
    const status = body.status !== undefined ? normalizeString(body.status) : 'Upcoming';
    if (!EVENT_STATUSES.includes(status)) {
      errors.push(`Status must be one of: ${EVENT_STATUSES.join(', ')}.`);
    } else {
      data.status = status;
    }
  }

  if (
    data.eventDate &&
    data.registrationDeadline &&
    data.registrationDeadline.getTime() > data.eventDate.getTime()
  ) {
    errors.push('Registration deadline cannot be after the event date.');
  }

  return {
    isValid: errors.length === 0,
    errors,
    data,
  };
};

export const validateAnnouncementPayload = (body = {}, { isUpdate = false } = {}) => {
  const errors = [];
  const data = {};
  const shouldCheck = (field) => !isUpdate || body[field] !== undefined;

  if (shouldCheck('title')) {
    const title = normalizeString(body.title);
    if (!title) errors.push('Announcement title is required.');
    else if (title.length > 180) errors.push('Title cannot exceed 180 characters.');
    else data.title = title;
  }

  if (shouldCheck('description')) {
    const description = normalizeString(body.description);
    if (!description) errors.push('Announcement description is required.');
    else if (description.length > 4000) errors.push('Description cannot exceed 4000 characters.');
    else data.description = description;
  }

  if (shouldCheck('category')) {
    const category = body.category !== undefined ? normalizeString(body.category) : 'General';
    if (!ANNOUNCEMENT_CATEGORIES.includes(category)) {
      errors.push(`Category must be one of: ${ANNOUNCEMENT_CATEGORIES.join(', ')}.`);
    } else {
      data.category = category;
    }
  }

  if (shouldCheck('priority')) {
    const priority = body.priority !== undefined ? normalizeString(body.priority) : 'Normal';
    if (!ANNOUNCEMENT_PRIORITIES.includes(priority)) {
      errors.push(`Priority must be one of: ${ANNOUNCEMENT_PRIORITIES.join(', ')}.`);
    } else {
      data.priority = priority;
    }
  }

  if (shouldCheck('expiryDate')) {
    const parsed = new Date(body.expiryDate);
    if (!body.expiryDate || Number.isNaN(parsed.getTime())) {
      errors.push('A valid expiry date is required.');
    } else {
      data.expiryDate = parsed;
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    data,
  };
};
