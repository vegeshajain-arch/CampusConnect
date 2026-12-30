import { parseIntervalMs, runAllConfiguredSyncs } from '../services/syncService.js';
import { getProviders } from '../services/providers/index.js';

let activeSyncTimer = null;
let activeInitialTimer = null;
let isSyncJobRunning = false;

/**
 * Starts a single periodic external opportunity sync job when explicitly enabled
 * via SYNC_ENABLED=true and at least one provider is configured.
 * Prevents duplicate scheduler registration and overlapping runs.
 */
export const startSyncJob = () => {
  if (activeSyncTimer || activeInitialTimer) {
    return activeSyncTimer;
  }

  const enabled = process.env.SYNC_ENABLED === 'true';
  if (!enabled) {
    console.log('[SyncJob] Scheduled sync disabled (set SYNC_ENABLED=true to enable).');
    return null;
  }

  const configured = getProviders().filter((p) => p.isConfigured());
  if (configured.length === 0) {
    console.warn('[SyncJob] SYNC_ENABLED=true, but no external providers are configured.');
    return null;
  }

  const intervalMs = parseIntervalMs();
  const run = async () => {
    if (isSyncJobRunning) {
      console.log('[SyncJob] Previous scheduled run still active; skipping overlap.');
      return;
    }
    isSyncJobRunning = true;
    try {
      const results = await runAllConfiguredSyncs({ trigger: 'scheduled' });
      for (const log of results) {
        console.log(
          `[SyncJob] ${log.provider}: ${log.status} (fetched=${log.fetchedCount}, inserted=${log.insertedCount}, updated=${log.updatedCount}, invalid=${log.invalidCount})`
        );
      }
    } catch (error) {
      console.error(`[SyncJob] Unexpected scheduler error: ${error.message}`);
    } finally {
      isSyncJobRunning = false;
    }
  };

  console.log(
    `[SyncJob] Scheduled sync enabled for ${configured.map((p) => p.id).join(', ')} every ${Math.round(
      intervalMs / 60000
    )} min.`
  );

  // Schedule first run 1 minute after boot to avoid startup contention
  activeInitialTimer = setTimeout(run, 60 * 1000);
  if (typeof activeInitialTimer.unref === 'function') activeInitialTimer.unref();

  activeSyncTimer = setInterval(run, intervalMs);
  if (typeof activeSyncTimer.unref === 'function') activeSyncTimer.unref();

  return activeSyncTimer;
};

export const stopSyncJob = () => {
  if (activeInitialTimer) {
    clearTimeout(activeInitialTimer);
    activeInitialTimer = null;
  }
  if (activeSyncTimer) {
    clearInterval(activeSyncTimer);
    activeSyncTimer = null;
  }
};
