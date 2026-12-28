import { useCallback, useEffect, useState } from 'react';
import {
  RefreshCw,
  Database,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Clock,
  Loader2,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  Activity,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card, CardHeader } from '../../components/common/Card';
import StatCard from '../../components/dashboard/StatCard';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Tabs from '../../components/common/Tabs';
import EmptyState from '../../components/common/EmptyState';
import syncService from '../../services/syncService';
import { getErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/dateUtils';

const LOGS_LIMIT = 10;

const HEALTH_BADGE = {
  healthy: { label: 'Healthy', variant: 'success', dot: true },
  ready: { label: 'Ready to Sync', variant: 'brand', dot: true },
  syncing: { label: 'Syncing...', variant: 'brand', dot: true },
  degraded: { label: 'Partial Errors', variant: 'warning', dot: true },
  error: { label: 'Last Run Failed', variant: 'danger', dot: true },
  not_configured: { label: 'Not Configured', variant: 'neutral', dot: false },
};

const LOG_STATUS_BADGE = {
  success: { label: 'Success', variant: 'success' },
  partial: { label: 'Partial', variant: 'warning' },
  failed: { label: 'Failed', variant: 'danger' },
  running: { label: 'Running', variant: 'brand' },
  skipped: { label: 'Skipped', variant: 'neutral' },
};

const formatDateTime = (value) => {
  if (!value) return 'Never';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatDuration = (ms) => {
  if (ms === null || ms === undefined) return '—';
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
};

const formatIntervalHours = (ms) => {
  if (!ms) return '—';
  const hours = ms / (60 * 60 * 1000);
  return hours >= 1 ? `${hours % 1 === 0 ? hours : hours.toFixed(1)}h` : `${Math.round(ms / 60000)}m`;
};

export default function DataSourceStatusPage() {
  const [sources, setSources] = useState([]);
  const [scheduler, setScheduler] = useState({ enabled: false, intervalMs: 21600000 });
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [statusError, setStatusError] = useState('');

  const [logs, setLogs] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [logsError, setLogsError] = useState('');

  const [syncingProviderId, setSyncingProviderId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadStatus = useCallback(async () => {
    setLoadingStatus(true);
    setStatusError('');
    try {
      const response = await syncService.getStatus();
      setSources(response.sources || []);
      setScheduler(response.scheduler || { enabled: false, intervalMs: 21600000 });
    } catch (err) {
      setStatusError(getErrorMessage(err, 'Unable to load data source status.'));
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  const loadLogs = useCallback(async () => {
    setLoadingLogs(true);
    setLogsError('');
    try {
      const response = await syncService.getLogs({
        page,
        limit: LOGS_LIMIT,
        status: statusFilter === 'all' ? '' : statusFilter,
      });
      setLogs(response.logs || []);
      setPagination(
        response.pagination || {
          page: 1,
          total: 0,
          totalPages: 1,
          hasNextPage: false,
          hasPrevPage: false,
        }
      );
    } catch (err) {
      setLogsError(getErrorMessage(err, 'Unable to load synchronization history.'));
    } finally {
      setLoadingLogs(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleRefreshAll = () => {
    loadStatus();
    loadLogs();
  };

  const handleManualSync = async (providerId, providerName) => {
    setSyncingProviderId(providerId);
    setFeedback({ type: '', message: '' });
    try {
      const response = await syncService.triggerSync(providerId);
      const logStatus = response.log?.status;
      setFeedback({
        type:
          logStatus === 'success' ? 'success' : logStatus === 'partial' ? 'warning' : 'error',
        message: response.message || `${providerName} sync finished.`,
      });
      setPage(1);
      await Promise.all([loadStatus(), loadLogs()]);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: getErrorMessage(err, `Unable to start ${providerName} synchronization.`),
      });
    } finally {
      setSyncingProviderId(null);
    }
  };

  const externalSources = sources.filter((s) => s.type === 'external');
  const configuredCount = externalSources.filter((s) => s.configured).length;
  const totalSyncedRecords = externalSources.reduce((acc, s) => acc + (s.records?.total || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Data Source Status"
        subtitle="Monitor modular external opportunity providers, trigger manual syncs, and review run history."
        badge={
          <Badge variant={scheduler.enabled ? 'success' : 'neutral'} dot={scheduler.enabled}>
            {scheduler.enabled
              ? `Auto-Sync Every ${formatIntervalHours(scheduler.intervalMs)}`
              : 'Auto-Sync Off'}
          </Badge>
        }
        actions={
          <Button
            variant="secondary"
            size="sm"
            icon={RefreshCw}
            onClick={handleRefreshAll}
            disabled={loadingStatus || loadingLogs}
          >
            Refresh
          </Button>
        }
      />

      {feedback.message && (
        <div
          role="alert"
          className={`rounded-xl border px-4 py-3 flex items-start gap-2.5 text-xs leading-relaxed ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : feedback.type === 'warning'
              ? 'border-amber-200 bg-amber-50 text-amber-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : feedback.type === 'warning' ? (
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Registered Providers"
          value={loadingStatus ? '—' : externalSources.length}
          hint={`${loadingStatus ? '—' : configuredCount} configured`}
          icon={Database}
          tone="brand"
        />
        <StatCard
          label="External Opportunities"
          value={loadingStatus ? '—' : totalSyncedRecords}
          hint="Stored in MongoDB"
          icon={Activity}
          tone="violet"
        />
        <StatCard
          label="Sync Runs Logged"
          value={loadingLogs ? '—' : pagination.total}
          hint="History persisted in SyncLog"
          icon={Clock}
          tone="sky"
        />
        <StatCard
          label="Scheduled Interval"
          value={scheduler.enabled ? formatIntervalHours(scheduler.intervalMs) : 'Manual'}
          hint={scheduler.enabled ? 'SYNC_ENABLED=true' : 'Set SYNC_ENABLED=true'}
          icon={RefreshCw}
          tone={scheduler.enabled ? 'emerald' : 'amber'}
        />
      </div>

      {/* Data Source Cards */}
      {statusError ? (
        <div
          role="alert"
          className="cc-card p-6 border-rose-200 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-2.5 text-sm text-rose-800">
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
            <span>{statusError}</span>
          </div>
          <Button variant="secondary" size="sm" onClick={loadStatus}>
            Retry
          </Button>
        </div>
      ) : loadingStatus ? (
        <div className="cc-card py-14 flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          <p className="text-sm text-slate-500">Checking data sources...</p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-5">
          {sources.map((source) => {
            const badgeMeta = HEALTH_BADGE[source.health] || HEALTH_BADGE.not_configured;
            const isSyncing = syncingProviderId === source.id || source.isRunning;
            const rateLimit = source.lastSync?.rateLimit;

            return (
              <Card key={source.id} className="flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-semibold text-slate-900">{source.name}</h3>
                        <Badge variant={badgeMeta.variant} dot={badgeMeta.dot}>
                          {badgeMeta.label}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                        {source.description}
                      </p>
                    </div>
                  </div>

                  {/* Supported Categories */}
                  <div className="flex flex-wrap gap-1.5">
                    {source.supportedCategories.map((cat) => (
                      <Badge key={cat} variant="neutral">
                        {cat}
                      </Badge>
                    ))}
                  </div>

                  {/* DB Record Counts */}
                  <div className="grid grid-cols-3 gap-2.5 pt-1">
                    <div className="rounded-xl bg-surface-canvas p-3 text-center">
                      <p className="text-lg font-bold text-slate-900 tabular-nums">
                        {source.records?.total || 0}
                      </p>
                      <p className="text-[11px] font-medium text-slate-500">Total</p>
                    </div>
                    <div className="rounded-xl bg-surface-canvas p-3 text-center">
                      <p className="text-lg font-bold text-emerald-700 tabular-nums">
                        {source.records?.active || 0}
                      </p>
                      <p className="text-[11px] font-medium text-slate-500">Active</p>
                    </div>
                    <div className="rounded-xl bg-surface-canvas p-3 text-center">
                      <p className="text-lg font-bold text-slate-500 tabular-nums">
                        {source.records?.expired || 0}
                      </p>
                      <p className="text-[11px] font-medium text-slate-500">Expired</p>
                    </div>
                  </div>

                  {/* Configuration hint for unconfigured external providers */}
                  {source.type === 'external' && !source.configured && source.configHint && (
                    <div className="rounded-xl border border-dashed border-surface-border bg-surface-subtle p-3 flex items-start gap-2.5 text-xs text-slate-600">
                      <KeyRound className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                      <span>{source.configHint}</span>
                    </div>
                  )}

                  {/* Latest sync summary */}
                  {source.type === 'external' && source.lastSync && (
                    <div className="rounded-xl border border-surface-border bg-surface-subtle/70 p-3 text-xs space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-slate-600">
                        <span className="font-medium">Last sync</span>
                        <span className="tabular-nums text-slate-900 font-semibold">
                          {formatDateTime(source.lastSync.startedAt)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-slate-500">
                        <span>Result</span>
                        <span className="tabular-nums">
                          {source.lastSync.insertedCount} added · {source.lastSync.updatedCount}{' '}
                          updated · {source.lastSync.invalidCount} skipped
                        </span>
                      </div>
                      {rateLimit?.limit !== null && rateLimit?.remaining !== null && (
                        <div className="flex items-center justify-between gap-2 text-slate-500">
                          <span>Daily quota remaining</span>
                          <span className="tabular-nums font-medium text-slate-700">
                            {rateLimit.remaining} / {rateLimit.limit}
                          </span>
                        </div>
                      )}
                      {source.lastSync.errorMessage && (
                        <p className="text-[11px] text-rose-700 pt-1 border-t border-surface-border">
                          {source.lastSync.errorMessage}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {source.type === 'external' && (
                  <div className="pt-3 border-t border-surface-border flex items-center justify-between gap-3">
                    <span className="text-[11px] text-slate-400">
                      Source key: <code className="text-slate-600">{source.sourceName}</code>
                    </span>
                    <Button
                      size="sm"
                      disabled={!source.configured || isSyncing}
                      onClick={() => handleManualSync(source.id, source.name)}
                      icon={isSyncing ? Loader2 : RefreshCw}
                    >
                      {isSyncing
                        ? 'Syncing...'
                        : source.configured
                        ? 'Sync Now'
                        : 'Key Required'}
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* SyncLog History */}
      <Card padding="none" className="overflow-hidden">
        <div className="px-6 pt-5 pb-3">
          <CardHeader
            title="Synchronisation History"
            subtitle="Every manual and scheduled run is recorded in MongoDB without deleting existing opportunities on failure."
            className="mb-3"
          />
          <Tabs
            tabs={[
              { id: 'all', label: 'All Runs' },
              { id: 'success', label: 'Success' },
              { id: 'partial', label: 'Partial' },
              { id: 'failed', label: 'Failed' },
            ]}
            activeTab={statusFilter}
            onChange={(next) => {
              setStatusFilter(next);
              setPage(1);
            }}
          />
        </div>

        {logsError ? (
          <div className="px-6 py-8 flex items-center justify-between gap-4 text-xs text-rose-800 bg-rose-50/50">
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
              {logsError}
            </span>
            <Button variant="secondary" size="sm" onClick={loadLogs}>
              Retry
            </Button>
          </div>
        ) : loadingLogs ? (
          <div className="py-14 flex flex-col items-center justify-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
            <p className="text-xs text-slate-500">Loading sync history...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-6">
            <EmptyState
              className="border-dashed shadow-none bg-surface-subtle/60"
              icon={RefreshCw}
              title="No synchronisation logs yet"
              description="Configure an external provider key in backend/.env and run a manual or scheduled sync to view history here."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-y border-surface-border bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-5">Provider</th>
                    <th className="py-3 px-4">Trigger</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Fetched</th>
                    <th className="py-3 px-4">Added</th>
                    <th className="py-3 px-4">Updated</th>
                    <th className="py-3 px-4">Invalid</th>
                    <th className="py-3 px-4">Duration</th>
                    <th className="py-3 px-5">Started</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border text-xs">
                  {logs.map((log) => {
                    const meta = LOG_STATUS_BADGE[log.status] || LOG_STATUS_BADGE.skipped;
                    return (
                      <tr key={log._id} className="hover:bg-surface-subtle/60 align-top">
                        <td className="py-3.5 px-5">
                          <div className="font-semibold text-slate-900">{log.sourceName}</div>
                          {log.errorMessage && (
                            <p className="mt-1 text-[11px] text-rose-700 max-w-xs line-clamp-2">
                              {log.errorMessage}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 capitalize text-slate-600">
                          <div>{log.trigger}</div>
                          {log.triggeredBy?.name && (
                            <div className="text-[11px] text-slate-400">
                              {log.triggeredBy.name}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <Badge variant={meta.variant} dot>
                            {meta.label}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4 tabular-nums text-slate-700">
                          {log.fetchedCount}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums font-semibold text-emerald-700">
                          +{log.insertedCount}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums text-brand-700">
                          {log.updatedCount}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums text-slate-500">
                          {log.invalidCount}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums text-slate-600 whitespace-nowrap">
                          {formatDuration(log.durationMs)}
                        </td>
                        <td className="py-3.5 px-5 tabular-nums text-slate-500 whitespace-nowrap">
                          {formatDate(log.startedAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {pagination.totalPages > 1 && (
              <div className="px-6 py-4 border-t border-surface-border flex items-center justify-between gap-4">
                <p className="text-xs text-slate-500 tabular-nums">
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!pagination.hasPrevPage}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    icon={ChevronLeft}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!pagination.hasNextPage}
                    onClick={() => setPage((p) => p + 1)}
                    iconRight={ChevronRight}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
