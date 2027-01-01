const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * Returns the YYYY-MM-DD key for a Date/ISO string in UTC (matching the project's
 * date-only storage convention of YYYY-MM-DDT12:00:00.000Z / T23:59:59.000Z).
 */
export const toEventDateKey = (value) => {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
};

/**
 * Returns today's YYYY-MM-DD key in UTC.
 */
export const getTodayDateKey = (now = new Date()) => {
  return now.toISOString().slice(0, 10);
};

/**
 * Returns true if the supplied eventDate falls on a calendar day strictly before today.
 */
export const isPastEventDate = (eventDate, now = new Date()) => {
  const key = toEventDateKey(eventDate);
  if (!key) return false;
  return key < getTodayDateKey(now);
};

/**
 * Combines eventDate (YYYY-MM-DD) and an HH:mm time string into a Date object in UTC.
 * Falls back to the provided defaultHour/defaultMinute when timeStr is missing/unparseable.
 */
export const parseEventDateTime = (eventDate, timeStr, { defaultHour = 0, defaultMinute = 0 } = {}) => {
  const dateKey = toEventDateKey(eventDate);
  if (!dateKey) return null;

  let hour = defaultHour;
  let minute = defaultMinute;
  if (typeof timeStr === 'string') {
    const match = timeStr.trim().match(TIME_REGEX);
    if (match) {
      hour = Number(match[1]);
      minute = Number(match[2]);
    }
  }

  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  const parsed = new Date(`${dateKey}T${hh}:${mm}:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

/**
 * Dynamically computes the authoritative event status from eventDate, startTime, endTime.
 * - Manually Cancelled events stay Cancelled.
 * - Events whose end date/time has passed are Completed.
 * - Events currently between start and end time are Ongoing.
 * - Future events are Upcoming.
 */
export const computeEventStatus = (event, now = new Date()) => {
  if (!event) return 'Upcoming';
  if (event.status === 'Cancelled') return 'Cancelled';

  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();
  const start = parseEventDateTime(event.eventDate, event.startTime, { defaultHour: 0, defaultMinute: 0 });
  const end = parseEventDateTime(event.eventDate, event.endTime, { defaultHour: 23, defaultMinute: 59 });

  if (!start || !end) {
    return event.status || 'Upcoming';
  }

  // Handle overnight events where endTime is earlier than startTime
  const adjustedEndMs =
    end.getTime() < start.getTime() ? end.getTime() + 24 * 60 * 60 * 1000 : end.getTime();

  if (nowMs >= adjustedEndMs) {
    return 'Completed';
  }
  if (nowMs >= start.getTime() && nowMs < adjustedEndMs) {
    return 'Ongoing';
  }
  return 'Upcoming';
};
