import { useCallback, useEffect, useState } from 'react';
import { Megaphone, Loader2, AlertCircle, Calendar } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import announcementService from '../../services/announcementService';
import { getErrorMessage } from '../../services/api';
import { ANNOUNCEMENT_PRIORITIES, PRIORITY_BADGE_MAP } from '../../utils/constants';
import { formatDate } from '../../utils/dateUtils';

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState([]);
  const [priorityFilter, setPriorityFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnnouncements = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await announcementService.list({ priority: priorityFilter });
      setAnnouncements(response.announcements || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load announcements right now.'));
    } finally {
      setLoading(false);
    }
  }, [priorityFilter]);

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Announcements"
        subtitle="Active campus updates, notices, and important deadlines from administrators."
        badge={
          <Badge variant="brand" dot>
            {loading ? 'Loading...' : `${announcements.length} Active`}
          </Badge>
        }
        actions={
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
            className="h-9 rounded-xl border border-surface-border bg-white px-3 text-xs font-semibold text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/15"
          >
            <option value="">All Priorities</option>
            {ANNOUNCEMENT_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
        }
      />

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 flex items-center justify-between gap-3 text-xs text-rose-800"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            {error}
          </span>
          <Button variant="ghost" size="sm" onClick={fetchAnnouncements}>
            Retry
          </Button>
        </div>
      )}

      {loading ? (
        <div className="cc-card py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          <p className="text-sm text-slate-500">Loading announcements...</p>
        </div>
      ) : announcements.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No active announcements"
          description={
            priorityFilter
              ? `No active announcements found with ${priorityFilter} priority.`
              : 'There are currently no active campus announcements. Expired notices are automatically hidden.'
          }
        />
      ) : (
        <div className="space-y-4">
          {announcements.map((item) => (
            <Card key={item._id} className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant={PRIORITY_BADGE_MAP[item.priority] || 'neutral'} dot>
                      {item.priority}
                    </Badge>
                    <Badge variant="brand">{item.category}</Badge>
                  </div>
                  <h2 className="text-base font-bold text-slate-900 pt-1">{item.title}</h2>
                </div>
                <span className="text-xs text-slate-400 tabular-nums shrink-0">
                  Posted {formatDate(item.createdAt)}
                </span>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {item.description}
              </p>

              <div className="pt-2 border-t border-surface-border flex items-center gap-1.5 text-xs text-slate-500 tabular-nums">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Valid until {formatDate(item.expiryDate)}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
