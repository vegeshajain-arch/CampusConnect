import { parseIntervalMs, runAllConfiguredSyncs } from '../services/syncService.js';
import { getProviders } from '../services/providers/index.js';

/**
 * Starts a periodic external opportunity sync job when explicitly enabled
 * via SYNC_ENABLED=true and at least one provider is configured.
 * Uses unref() so the timer never blocks graceful shutdown or tests.
 */
export const startSyncJob = () => {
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
    try {
      const results = await runAllConfiguredSyncs({ trigger: 'scheduled' });
      for (const log of results) {
        console.log(
          `[SyncJob] ${log.provider}: ${log.status} (fetched=${log.fetchedCount}, inserted=${log.insertedCount}, updated=${log.updatedCount}, invalid=${log.invalidCount})`
        );
      }
    } catch (error) {
      console.error(`[SyncJob] Unexpected scheduler error: ${error.message}`);
    }
  };

  console.log(
    `[SyncJob] Scheduled sync enabled for ${configured.map((p) => p.id).join(', ')} every ${Math.round(
      intervalMs / 60000
    )} min.`
  );

  // Schedule periodic runs (first run waits 1 minute after boot to avoid startup contention)
  const initialTimer = setTimeout(run, 60 * 1000);
  if (typeof initialTimer.unref === 'function') initialTimer.unref();

  const timer = setInterval(run, intervalMs);
  if (typeof timer.unref === 'function') timer.unref();

  return timer;
};
