import Opportunity from '../models/Opportunity.js';

/**
 * Returns true if the supplied deadline date has already passed.
 */
export const isDeadlineExpired = (deadline) => {
  if (!deadline) return true;
  const parsed = deadline instanceof Date ? deadline : new Date(deadline);
  if (Number.isNaN(parsed.getTime())) return true;
  return parsed.getTime() < Date.now();
};

/**
 * Marks all active opportunities whose deadline has passed as 'Expired'.
 * Expired records are preserved in MongoDB and never permanently deleted.
 */
export const markExpiredOpportunities = async () => {
  const now = new Date();
  const result = await Opportunity.updateMany(
    {
      status: 'Active',
      deadline: { $lt: now },
    },
    {
      $set: { status: 'Expired' },
    }
  );

  return result.modifiedCount || 0;
};

/**
 * Starts a lightweight periodic job to sync deadline-based expiry status.
 * Uses unref() so the timer never blocks graceful shutdown or tests.
 */
export const startExpiryCheckJob = (intervalMs = 15 * 60 * 1000) => {
  const run = async () => {
    try {
      const updated = await markExpiredOpportunities();
      if (updated > 0) {
        console.log(`[ExpiryJob] Marked ${updated} opportunity record(s) as Expired.`);
      }
    } catch (error) {
      console.error(`[ExpiryJob] Failed to check expired opportunities: ${error.message}`);
    }
  };

  run();
  const timer = setInterval(run, intervalMs);
  if (typeof timer.unref === 'function') {
    timer.unref();
  }
  return timer;
};
