import {
  OPPORTUNITY_CATEGORIES,
  OPPORTUNITY_MODES,
} from '../models/Opportunity.js';

const normalizeString = (value) => (typeof value === 'string' ? value.trim() : '');

export const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.hostname);
  } catch {
    return false;
  }
};

export const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

/**
 * Validates opportunity creation or update payloads.
 */
export const validateOpportunityPayload = (body = {}, { isUpdate = false } = {}) => {
  const errors = [];
  const data = {};

  const shouldCheck = (field) => !isUpdate || body[field] !== undefined;

  if (shouldCheck('title')) {
    const title = normalizeString(body.title);
    if (!title) {
      errors.push('Title is required.');
    } else if (title.length > 180) {
      errors.push('Title cannot exceed 180 characters.');
    } else {
      data.title = title;
    }
  }

  if (shouldCheck('organisation')) {
    const organisation = normalizeString(body.organisation);
    if (!organisation) {
      errors.push('Organisation is required.');
    } else if (organisation.length > 140) {
      errors.push('Organisation cannot exceed 140 characters.');
    } else {
      data.organisation = organisation;
    }
  }

  if (shouldCheck('description')) {
    const description = normalizeString(body.description);
    if (!description) {
      errors.push('Description is required.');
    } else if (description.length > 5000) {
      errors.push('Description cannot exceed 5000 characters.');
    } else {
      data.description = description;
    }
  }

  if (shouldCheck('category')) {
    const category = normalizeString(body.category);
    if (!OPPORTUNITY_CATEGORIES.includes(category)) {
      errors.push(`Category must be one of: ${OPPORTUNITY_CATEGORIES.join(', ')}.`);
    } else {
      data.category = category;
    }
  }

  if (shouldCheck('location')) {
    const location = normalizeString(body.location);
    if (location.length > 140) {
      errors.push('Location cannot exceed 140 characters.');
    } else {
      data.location = location || 'Remote';
    }
  }

  if (shouldCheck('mode')) {
    const mode = normalizeString(body.mode);
    if (!OPPORTUNITY_MODES.includes(mode)) {
      errors.push(`Mode must be one of: ${OPPORTUNITY_MODES.join(', ')}.`);
    } else {
      data.mode = mode;
    }
  }

  if (shouldCheck('stipendOrPrize')) {
    const stipendOrPrize = normalizeString(body.stipendOrPrize);
    if (stipendOrPrize.length > 120) {
      errors.push('Stipend or prize cannot exceed 120 characters.');
    } else {
      data.stipendOrPrize = stipendOrPrize;
    }
  }

  if (shouldCheck('applicationUrl')) {
    const applicationUrl = normalizeString(body.applicationUrl);
    if (!applicationUrl) {
      errors.push('Application URL is required.');
    } else if (!isValidHttpUrl(applicationUrl)) {
      errors.push('Application URL must be a valid http:// or https:// URL.');
    } else {
      data.applicationUrl = applicationUrl;
    }
  }

  if (shouldCheck('sourceName')) {
    const sourceName = normalizeString(body.sourceName);
    if (sourceName.length > 80) {
      errors.push('Source name cannot exceed 80 characters.');
    } else {
      data.sourceName = sourceName || 'CampusConnect Admin';
    }
  }

  if (shouldCheck('externalId')) {
    if (body.externalId === null || body.externalId === undefined || body.externalId === '') {
      data.externalId = null;
    } else {
      const externalId = normalizeString(body.externalId);
      if (externalId.length > 160) {
        errors.push('External ID cannot exceed 160 characters.');
      } else {
        data.externalId = externalId || null;
      }
    }
  }

  if (shouldCheck('status')) {
    const status = body.status !== undefined ? normalizeString(body.status) : 'Active';
    if (!['Active', 'Expired'].includes(status)) {
      errors.push('Status must be Active or Expired.');
    } else {
      data.status = status;
    }
  }

  if (shouldCheck('deadline')) {
    if (!body.deadline) {
      errors.push('Application deadline is required.');
    } else {
      const parsedDeadline = new Date(body.deadline);
      if (Number.isNaN(parsedDeadline.getTime())) {
        errors.push('Application deadline must be a valid date.');
      } else {
        data.deadline = parsedDeadline;
      }
    }
  }

  if (body.lastVerifiedAt !== undefined) {
    const parsedVerified = new Date(body.lastVerifiedAt);
    if (Number.isNaN(parsedVerified.getTime())) {
      errors.push('Last verified date must be a valid date.');
    } else {
      data.lastVerifiedAt = parsedVerified;
    }
  }

  // On creation, Active opportunities must have a future deadline.
  if (
    !isUpdate &&
    data.deadline &&
    (data.status || 'Active') === 'Active' &&
    data.deadline.getTime() < Date.now()
  ) {
    errors.push('Deadline for an Active opportunity must be in the future.');
  }

  return {
    isValid: errors.length === 0,
    errors,
    data,
  };
};

/**
 * Validates and normalises query parameters for listing/searching opportunities.
 */
export const validateOpportunityQuery = (query = {}, { isAdmin = false } = {}) => {
  const errors = [];

  const pageRaw = query.page !== undefined ? Number(query.page) : 1;
  const limitRaw = query.limit !== undefined ? Number(query.limit) : 12;

  if (!Number.isInteger(pageRaw) || pageRaw < 1 || pageRaw > 10000) {
    errors.push('Page must be a positive integer.');
  }
  if (!Number.isInteger(limitRaw) || limitRaw < 1 || limitRaw > 50) {
    errors.push('Limit must be an integer between 1 and 50.');
  }

  const search = normalizeString(query.search).slice(0, 100);
  const location = normalizeString(query.location).slice(0, 100);

  let categories = [];
  if (query.category) {
    const rawCats = Array.isArray(query.category)
      ? query.category
      : String(query.category).split(',');
    categories = rawCats.map((c) => c.trim()).filter(Boolean);
    const invalidCat = categories.find((c) => !OPPORTUNITY_CATEGORIES.includes(c));
    if (invalidCat) {
      errors.push(`Invalid category filter: ${invalidCat}.`);
    }
  }

  let modes = [];
  if (query.mode) {
    const rawModes = Array.isArray(query.mode) ? query.mode : String(query.mode).split(',');
    modes = rawModes.map((m) => m.trim()).filter(Boolean);
    const invalidMode = modes.find((m) => !OPPORTUNITY_MODES.includes(m));
    if (invalidMode) {
      errors.push(`Invalid mode filter: ${invalidMode}.`);
    }
  }

  const sortRaw = normalizeString(query.sort) || 'newest';
  if (!['newest', 'deadline'].includes(sortRaw)) {
    errors.push("Sort must be 'newest' or 'deadline'.");
  }

  let status = isAdmin ? 'all' : 'Active';
  if (query.status !== undefined && query.status !== '') {
    const statusRaw = normalizeString(query.status);
    if (!['Active', 'Expired', 'all'].includes(statusRaw)) {
      errors.push("Status filter must be 'Active', 'Expired', or 'all'.");
    } else if (isAdmin) {
      status = statusRaw;
    } else {
      // Non-admin queries always return Active opportunities only
      status = 'Active';
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    params: {
      page: pageRaw,
      limit: limitRaw,
      search,
      location,
      categories,
      modes,
      sort: sortRaw,
      status,
    },
  };
};
