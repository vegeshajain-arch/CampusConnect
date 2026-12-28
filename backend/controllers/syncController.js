import SyncLog, { SYNC_STATUSES } from '../models/SyncLog.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getDataSourceStatus, runProviderSync } from '../services/syncService.js';

/**
 * @desc    Get health, DB counts, and latest sync info for all data sources
 * @route   GET /api/admin/sync/status
 * @access  Admin
 */
export const getSyncStatus = asyncHandler(async (_req, res) => {
  const status = await getDataSourceStatus();

  res.status(200).json({
    success: true,
    ...status,
  });
});

/**
 * @desc    Get paginated synchronization history logs
 * @route   GET /api/admin/sync/logs
 * @access  Admin
 */
export const getSyncLogs = asyncHandler(async (req, res) => {
  const pageRaw = req.query.page !== undefined ? Number(req.query.page) : 1;
  const limitRaw = req.query.limit !== undefined ? Number(req.query.limit) : 15;

  if (!Number.isInteger(pageRaw) || pageRaw < 1 || pageRaw > 10000) {
    res.status(400);
    throw new Error('Page must be a positive integer.');
  }
  if (!Number.isInteger(limitRaw) || limitRaw < 1 || limitRaw > 50) {
    res.status(400);
    throw new Error('Limit must be an integer between 1 and 50.');
  }

  const filter = {};
  if (typeof req.query.provider === 'string' && req.query.provider.trim()) {
    filter.provider = req.query.provider.trim().toLowerCase();
  }
  if (typeof req.query.status === 'string' && req.query.status.trim()) {
    const statusQuery = req.query.status.trim().toLowerCase();
    if (!SYNC_STATUSES.includes(statusQuery)) {
      res.status(400);
      throw new Error(`Invalid status filter. Must be one of: ${SYNC_STATUSES.join(', ')}.`);
    }
    filter.status = statusQuery;
  }

  const skip = (pageRaw - 1) * limitRaw;

  const [logs, total] = await Promise.all([
    SyncLog.find(filter)
      .sort({ startedAt: -1 })
      .skip(skip)
      .limit(limitRaw)
      .populate('triggeredBy', 'name email')
      .lean(),
    SyncLog.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limitRaw) || 1;

  res.status(200).json({
    success: true,
    logs,
    pagination: {
      page: pageRaw,
      limit: limitRaw,
      total,
      totalPages,
      hasNextPage: pageRaw < totalPages,
      hasPrevPage: pageRaw > 1,
    },
  });
});

/**
 * @desc    Trigger a manual synchronization for a registered external provider
 * @route   POST /api/admin/sync/:providerId
 * @access  Admin
 */
export const triggerProviderSync = asyncHandler(async (req, res) => {
  const { providerId } = req.params;

  try {
    const log = await runProviderSync(providerId, {
      trigger: 'manual',
      triggeredBy: req.user._id,
    });

    res.status(200).json({
      success: log.status !== 'failed',
      message:
        log.status === 'success'
          ? `Sync completed: ${log.insertedCount} added, ${log.updatedCount} updated.`
          : log.status === 'partial'
          ? `Sync finished with partial errors: ${log.insertedCount} added, ${log.updatedCount} updated.`
          : `Sync failed: ${log.errorMessage || 'Upstream provider error.'}`,
      log,
    });
  } catch (error) {
    res.status(error.statusCode || 500);
    throw error;
  }
});
