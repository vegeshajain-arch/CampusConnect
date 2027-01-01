import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  Plus,
  Pencil,
  Trash2,
  Users,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import Tabs from '../../components/common/Tabs';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import eventService from '../../services/eventService';
import { getErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/dateUtils';

export default function ManageEventsPage() {
  const [statusTab, setStatusTab] = useState('all');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await eventService.list({ status: statusTab });
      setEvents(response.events || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load college events.'));
    } finally {
      setLoading(false);
    }
  }, [statusTab]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleDelete = async (id) => {
    setBusyId(id);
    setError('');
    try {
      await eventService.remove(id);
      setConfirmDeleteId(null);
      await fetchEvents();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to delete event.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage College Events"
        subtitle="Create, update, cancel, or inspect registrations for campus events."
        badge={
          <Badge variant="violet" dot>
            {loading ? 'Loading...' : `${events.length} Events`}
          </Badge>
        }
        actions={
          <>
            <Button variant="secondary" size="sm" icon={RefreshCw} onClick={fetchEvents}>
              Refresh
            </Button>
            <Link to="/admin/events/new">
              <Button icon={Plus}>Create Event</Button>
            </Link>
          </>
        }
      />

      <Tabs
        tabs={[
          { id: 'all', label: 'All Events' },
          { id: 'Upcoming', label: 'Upcoming' },
          { id: 'Ongoing', label: 'Ongoing' },
          { id: 'Completed', label: 'Completed' },
          { id: 'Cancelled', label: 'Cancelled' },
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
          <p className="text-sm text-slate-500">Loading college events...</p>
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No college events found"
          description="Publish your first campus workshop, seminar, hackathon, or fest."
          secondaryAction={
            <Link to="/admin/events/new">
              <Button icon={Plus}>Create Event</Button>
            </Link>
          }
        />
      ) : (
        <div className="cc-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-border bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Event</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Date & Time</th>
                  <th className="py-3.5 px-4">Venue</th>
                  <th className="py-3.5 px-4">Seats</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border text-sm">
                {events.map((event) => {
                  const statusVariant =
                    event.status === 'Upcoming'
                      ? 'success'
                      : event.status === 'Ongoing'
                      ? 'warning'
                      : event.status === 'Cancelled'
                      ? 'danger'
                      : 'neutral';
                  const isBusy = busyId === event._id;

                  return (
                    <tr key={event._id} className="hover:bg-surface-subtle/70 transition-colors">
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-semibold text-slate-900 truncate">{event.title}</div>
                        <div className="text-xs text-slate-500 truncate mt-0.5">
                          {event.organizer}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge variant="brand">{event.category}</Badge>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs tabular-nums text-slate-700">
                        <div>{formatDate(event.eventDate)}</div>
                        <div className="text-slate-400">
                          {event.startTime} – {event.endTime}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 max-w-[180px] truncate">
                        {event.venue}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs tabular-nums font-medium text-slate-700">
                        {event.registeredCount} / {event.maxParticipants}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge
                          variant={statusVariant}
                          dot={event.status === 'Upcoming' || event.status === 'Ongoing'}
                        >
                          {event.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        {confirmDeleteId === event._id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              size="sm"
                              variant="danger"
                              disabled={isBusy}
                              onClick={() => handleDelete(event._id)}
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
                              to={`/admin/registrations?eventId=${event._id}`}
                              className="p-2 rounded-lg text-slate-400 hover:text-brand-700 hover:bg-brand-50 transition-colors"
                              title="View registrations"
                            >
                              <Users className="h-4 w-4" />
                            </Link>
                            <Link
                              to={`/admin/events/${event._id}/edit`}
                              className="p-2 rounded-lg text-slate-400 hover:text-brand-700 hover:bg-brand-50 transition-colors"
                              title="Edit event"
                            >
                              <Pencil className="h-4 w-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(event._id)}
                              className="p-2 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                              title="Delete event"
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
