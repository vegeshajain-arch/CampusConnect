import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Megaphone,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import Tabs from '../../components/common/Tabs';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import announcementService from '../../services/announcementService';
import { getErrorMessage } from '../../services/api';
import { PRIORITY_BADGE_MAP } from '../../utils/constants';
import { formatDate } from '../../utils/dateUtils';

export default function ManageAnnouncementsPage() {
  const [statusTab, setStatusTab] = useState('all');
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const fetchAnnouncements = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await announcementService.list({ status: statusTab });
      setAnnouncements(response.announcements || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load announcements.'));
    } finally {
      setLoading(false);
    }
  }, [statusTab]);

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  const handleDelete = async (id) => {
    setBusyId(id);
    setError('');
    try {
      await announcementService.remove(id);
      setConfirmDeleteId(null);
      await fetchAnnouncements();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to delete announcement.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage Announcements"
        subtitle="Publish prioritised campus announcements with expiry dates."
        badge={
          <Badge variant="violet" dot>
            {loading ? 'Loading...' : `${announcements.length} Notices`}
          </Badge>
        }
        actions={
          <>
            <Button variant="secondary" size="sm" icon={RefreshCw} onClick={fetchAnnouncements}>
              Refresh
            </Button>
            <Link to="/admin/announcements/new">
              <Button icon={Plus}>New Announcement</Button>
            </Link>
          </>
        }
      />

      <Tabs
        tabs={[
          { id: 'all', label: 'All Notices' },
          { id: 'active', label: 'Active' },
          { id: 'expired', label: 'Expired' },
        ]}
        activeTab={statusTab}
        onChange={setStatusTab}
      />

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 flex items-center gap-2 text-xs text-rose-800"
        >
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          <span>{error}</span>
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
          title="No announcements found"
          description="Publish campus updates that automatically display in Student Dashboards until their expiry date."
          secondaryAction={
            <Link to="/admin/announcements/new">
              <Button icon={Plus}>Publish Announcement</Button>
            </Link>
          }
        />
      ) : (
        <div className="cc-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-border bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Announcement</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Priority</th>
                  <th className="py-3.5 px-4">Expiry Date</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border text-sm">
                {announcements.map((item) => {
                  const isBusy = busyId === item._id;
                  return (
                    <tr key={item._id} className="hover:bg-surface-subtle/70">
                      <td className="py-3.5 px-4 max-w-md">
                        <div className="font-semibold text-slate-900 truncate">{item.title}</div>
                        <div className="text-xs text-slate-500 truncate mt-0.5">
                          {item.description}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge variant="brand">{item.category}</Badge>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge variant={PRIORITY_BADGE_MAP[item.priority] || 'neutral'} dot>
                          {item.priority}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs tabular-nums text-slate-700">
                        {formatDate(item.expiryDate)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge variant={item.isExpired ? 'danger' : 'success'} dot>
                          {item.isExpired ? 'Expired' : 'Active'}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        {confirmDeleteId === item._id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              size="sm"
                              variant="danger"
                              disabled={isBusy}
                              onClick={() => handleDelete(item._id)}
                            >
                              {isBusy ? 'Deleting...' : 'Confirm'}
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <Link
                              to={`/admin/announcements/${item._id}/edit`}
                              className="p-2 rounded-lg text-slate-400 hover:text-brand-700 hover:bg-brand-50 transition-colors"
                              title="Edit announcement"
                            >
                              <Pencil className="h-4 w-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item._id)}
                              className="p-2 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                              title="Delete announcement"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
