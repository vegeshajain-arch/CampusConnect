/**
 * Lightweight zero-dependency in-memory rate limiter for Express routes.
 * Includes bounded map eviction and unref()'d cleanup timer so it never leaks memory.
 */
const MAX_STORE_ENTRIES = 10000;

export const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 60,
  message = 'Too many requests. Please try again later.',
  keyGenerator,
  skipInTest = true,
} = {}) => {
  const hits = new Map();

  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (entry.resetAt <= now) {
        hits.delete(key);
      }
    }
  }, Math.min(windowMs, 5 * 60 * 1000));

  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref();
  }

  return (req, res, next) => {
    if (skipInTest && process.env.NODE_ENV === 'test') {
      return next();
    }

    const now = Date.now();
    const key =
      typeof keyGenerator === 'function'
        ? keyGenerator(req)
        : req.user?._id?.toString() || req.ip || 'unknown';

    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      if (hits.size >= MAX_STORE_ENTRIES) {
        const oldestKey = hits.keys().next().value;
        if (oldestKey !== undefined) hits.delete(oldestKey);
      }
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }

    entry.count += 1;

    const remaining = Math.max(0, max - entry.count);
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(entry.resetAt / 1000)));

    if (entry.count > max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.status(429);
      return next(new Error(message));
    }

    return next();
  };
};

export const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many sign-in attempts. Please wait 15 minutes and try again.',
  keyGenerator: (req) => `login:${req.ip}`,
});

export const registerRateLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 15,
  message: 'Too many registration attempts from this network. Please try again later.',
  keyGenerator: (req) => `register:${req.ip}`,
});

export const uploadRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many image upload requests. Please try again shortly.',
  keyGenerator: (req) => `upload:${req.user?._id?.toString() || req.ip}`,
});

export const eventActionRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many event registration requests. Please slow down and try again.',
  keyGenerator: (req) => `event-reg:${req.user?._id?.toString() || req.ip}`,
});

export const syncRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many synchronization requests. Please wait before triggering another sync.',
  keyGenerator: (req) => `sync:${req.user?._id?.toString() || req.ip}`,
});
