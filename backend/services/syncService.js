import Opportunity from '../models/Opportunity.js';
import SyncLog from '../models/SyncLog.js';
import { getProviderById, getProviders } from './providers/index.js';
import { validateOpportunityPayload } from '../utils/opportunityValidators.js';
import { markExpiredOpportunities } from './expiryService.js';

const runningProviders = new Set();

export const isProviderRunning = (providerId) => {
  if (typeof providerId !== 'string') return false;
  return runningProviders.has(providerId.trim().toLowerCase());
};

const createSyncError = (message, statusCode) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

/**
 * Runs synchronisation for a single registered provider.
 * Preserves existing MongoDB records whenever an external API fails or returns partial data.
 */
export const runProviderSync = async (
  providerId,
  { trigger = 'manual', triggeredBy = null, fetchImpl } = {}
) => {
  const provider = getProviderById(providerId);
  if (!provider) {
    throw createSyncError(`Unknown data provider: "${providerId}".`, 404);
  }

  if (!provider.isConfigured()) {
    throw createSyncError(
      `${provider.name} is not configured. ${provider.getConfigHint?.() || ''}`.trim(),
      400
    );
  }

  if (runningProviders.has(provider.id)) {
    throw createSyncError(`${provider.name} synchronisation is already in progress.`, 409);
  }

  runningProviders.add(provider.id);
  const startedAt = new Date();

  const logEntry = await SyncLog.create({
    provider: provider.id,
    sourceName: provider.sourceName,
    trigger,
    status: 'running',
    startedAt,
    triggeredBy: triggeredBy || null,
  });

  let fetchedCount = 0;
  let insertedCount = 0;
  let updatedCount = 0;
  let skippedDuplicates = 0;
  let invalidCount = 0;
  let rateLimit = { limit: null, remaining: null };
  let finalStatus = 'success';
  const errorMessages = [];

  try {
    const result = await provider.fetchOpportunities({ fetchImpl });
    const items = Array.isArray(result?.items) ? result.items : [];
    const fetchErrors = Array.isArray(result?.errors) ? result.errors : [];
    rateLimit = result?.rateLimit || { limit: null, remaining: null };
    fetchedCount = items.length;

    if (fetchErrors.length > 0) {
      errorMessages.push(...fetchErrors);
    }

    for (const rawItem of items) {
      const candidate = {
        ...rawItem,
        sourceName: provider.sourceName,
      };

      const { isValid, data } = validateOpportunityPayload(candidate, { isUpdate: false });
      if (!isValid || !data.externalId) {
        invalidCount += 1;
        continue;
      }

      try {
        const existing = await Opportunity.findOne({
          sourceName: provider.sourceName,
          externalId: data.externalId,
        });

        if (existing) {
          // Preserve admin-customized external opportunities during re-sync
          if (existing.isManuallyEdited) {
            existing.lastVerifiedAt = new Date();
            if (existing.deadline && existing.deadline.getTime() < Date.now()) {
              existing.status = 'Expired';
            }
            await existing.save();
            skippedDuplicates += 1;
          } else {
            existing.title = data.title;
            existing.organisation = data.organisation;
            existing.description = data.description;
            existing.category = data.category;
            existing.location = data.location;
            existing.mode = data.mode;
            existing.stipendOrPrize = data.stipendOrPrize;
            existing.deadline = data.deadline;
            existing.applicationUrl = data.applicationUrl;
            existing.status = data.status;
            existing.lastVerifiedAt = new Date();
            await existing.save();
            updatedCount += 1;
          }
        } else {
          await Opportunity.create({
            ...data,
            sourceName: provider.sourceName,
            lastVerifiedAt: new Date(),
            createdBy: null,
          });
          insertedCount += 1;
        }
      } catch (itemError) {
        if (itemError?.code === 11000) {
          skippedDuplicates += 1;
        } else {
          invalidCount += 1;
        }
      }
    }

    await markExpiredOpportunities();

    if (errorMessages.length > 0) {
      finalStatus = fetchedCount > 0 ? 'partial' : 'failed';
    } else {
      finalStatus = 'success';
    }
  } catch (error) {
    finalStatus = 'failed';
    errorMessages.push(error.message || 'Synchronisation failed due to an unexpected error.');
  } finally {
    runningProviders.delete(provider.id);
  }

  const finishedAt = new Date();
  const durationMs = Math.max(0, finishedAt.getTime() - startedAt.getTime());

  logEntry.status = finalStatus;
  logEntry.finishedAt = finishedAt;
  logEntry.durationMs = durationMs;
  logEntry.fetchedCount = fetchedCount;
  logEntry.insertedCount = insertedCount;
  logEntry.updatedCount = updatedCount;
  logEntry.skippedDuplicates = skippedDuplicates;
  logEntry.invalidCount = invalidCount;
  logEntry.rateLimit = rateLimit;
  logEntry.errorMessage = errorMessages.join(' | ').slice(0, 1000);
  await logEntry.save();

  return logEntry.toJSON();
};

/**
 * Runs sync sequentially across all configured external providers (used by scheduler).
 */
export const runAllConfiguredSyncs = async ({ trigger = 'scheduled', fetchImpl } = {}) => {
  const providers = getProviders();
  const results = [];

  for (const provider of providers) {
    if (!provider.isConfigured()) {
      continue;
    }
    if (isProviderRunning(provider.id)) {
      continue;
    }
    try {
      const log = await runProviderSync(provider.id, { trigger, fetchImpl });
      results.push(log);
    } catch (error) {
      console.error(`[SyncJob] Provider "${provider.id}" error: ${error.message}`);
    }
  }

  return results;
};

/**
 * Builds the live status overview for Admin Dashboard and DataSourceStatusPage.
 */
export const getDataSourceStatus = async () => {
  await markExpiredOpportunities();
  const now = new Date();
  const providers = getProviders();

  const [sourceCountsAgg, latestLogsAgg] = await Promise.all([
    Opportunity.aggregate([
      {
        $group: {
          _id: '$sourceName',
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
    SyncLog.aggregate([
      { $sort: { startedAt: -1 } },
      {
        $group: {
          _id: '$provider',
          latestLog: { $first: '$$ROOT' },
        },
      },
    ]),
  ]);

  const countsBySource = new Map(sourceCountsAgg.map((entry) => [entry._id, entry]));
  const latestLogByProvider = new Map(latestLogsAgg.map((entry) => [entry._id, entry.latestLog]));

  const externalSources = providers.map((provider) => {
    const counts = countsBySource.get(provider.sourceName) || { total: 0, active: 0 };
    const latest = latestLogByProvider.get(provider.id) || null;
    const configured = provider.isConfigured();

    let health = 'not_configured';
    if (isProviderRunning(provider.id)) {
      health = 'syncing';
    } else if (!configured) {
      health = 'not_configured';
    } else if (!latest) {
      health = 'ready';
    } else if (latest.status === 'success') {
      health = 'healthy';
    } else if (latest.status === 'partial') {
      health = 'degraded';
    } else if (latest.status === 'failed') {
      health = 'error';
    } else {
      health = 'ready';
    }

    return {
      id: provider.id,
      name: provider.name,
      sourceName: provider.sourceName,
      type: 'external',
      description: provider.description,
      supportedCategories: provider.supportedCategories,
      configured,
      configHint: configured ? '' : provider.getConfigHint?.() || '',
      isRunning: isProviderRunning(provider.id),
      health,
      records: {
        total: counts.total || 0,
        active: counts.active || 0,
        expired: (counts.total || 0) - (counts.active || 0),
      },
      lastSync: latest
        ? {
            _id: latest._id,
            trigger: latest.trigger,
            status: latest.status,
            startedAt: latest.startedAt,
            finishedAt: latest.finishedAt,
            durationMs: latest.durationMs,
            fetchedCount: latest.fetchedCount,
            insertedCount: latest.insertedCount,
            updatedCount: latest.updatedCount,
            skippedDuplicates: latest.skippedDuplicates,
            invalidCount: latest.invalidCount,
            errorMessage: latest.errorMessage,
            rateLimit: latest.rateLimit || { limit: null, remaining: null },
          }
        : null,
    };
  });

  const adminCounts = countsBySource.get('CampusConnect Admin') || { total: 0, active: 0 };
  const externalSourceNames = new Set(providers.map((p) => p.sourceName));
  let otherTotal = 0;
  let otherActive = 0;
  for (const [source, row] of countsBySource.entries()) {
    if (source !== 'CampusConnect Admin' && !externalSourceNames.has(source)) {
      otherTotal += row.total || 0;
      otherActive += row.active || 0;
    }
  }

  const totalAdmin = (adminCounts.total || 0) + otherTotal;
  const activeAdmin = (adminCounts.active || 0) + otherActive;

  const manualSource = {
    id: 'manual',
    name: 'Admin Curated Listings',
    sourceName: 'CampusConnect Admin',
    type: 'manual',
    description:
      'Internships, scholarships, workshops, and college-curated opportunities managed in MongoDB.',
    supportedCategories: [
      'Internships',
      'Hackathons',
      'Coding Competitions',
      'Case Competitions',
      'Scholarships',
      'Workshops',
      'Other Opportunities',
    ],
    configured: true,
    configHint: '',
    isRunning: false,
    health: 'healthy',
    records: {
      total: totalAdmin,
      active: activeAdmin,
      expired: totalAdmin - activeAdmin,
    },
    lastSync: null,
  };

  return {
    sources: [manualSource, ...externalSources],
    scheduler: {
      enabled: process.env.SYNC_ENABLED === 'true',
      intervalMs: parseIntervalMs(),
    },
  };
};

export const parseIntervalMs = () => {
  const DEFAULT_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours
  const MIN_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes
  const raw = Number(process.env.SYNC_INTERVAL_MS);
  if (!Number.isFinite(raw) || raw < MIN_INTERVAL_MS) {
    return DEFAULT_INTERVAL_MS;
  }
  return Math.floor(raw);
};
