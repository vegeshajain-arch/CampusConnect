import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Users, Loader2, AlertCircle } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';
import { Card } from '../../components/common/Card';
import eventService from '../../services/eventService';
import { getErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/dateUtils';

export default function EventRegistrationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialEventId = searchParams.get('eventId') || '';

  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(initialEventId);
  const [details, setDetails] = useState(null);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingRegs, setLoadingRegs] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadEvents = async () => {
      setLoadingEvents(true);
      try {
        const response = await eventService.list({ status: 'all' });
        const list = response.events || [];
        setEvents(list);
        if (!selectedEventId && list.length > 0) {
          setSelectedEventId(list[0]._id);
        }
      } catch (err) {
        setError(getErrorMessage(err, 'Unable to load events list.'));
      } finally {
        setLoadingEvents(false);
      }
    };
    loadEvents();
  }, [selectedEventId]);

  const loadRegistrations = useCallback(async (eventId) => {
    if (!eventId) {
      setDetails(null);
      return;
    }
    setLoadingRegs(true);
    setError('');
    try {
      const response = await eventService.getRegistrations(eventId);
      setDetails(response);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load registrations for this event.'));
    } finally {
      setLoadingRegs(false);
    }
  }, []);

  useEffect(() => {
    loadRegistrations(selectedEventId);
  }, [selectedEventId, loadRegistrations]);

  const handleEventChange = (e) => {
    const nextId = e.target.value;
    setSelectedEventId(nextId);
    if (nextId) {
      setSearchParams({ eventId: nextId });
    } else {
      setSearchParams({});
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Event Registrations"
        subtitle="Inspect student registrations and seat availability for each campus event."
        actions={
          events.length > 0 && (
            <select
              value={selectedEventId}
              onChange={handleEventChange}
              aria-label="Select event"
              className="h-10 rounded-xl border border-surface-border bg-white px-3 text-xs font-semibold text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/15 max-w-xs"
            >
              {events.map((event) => (
                <option key={event._id} value={event._id}>
                  {event.title} ({event.registeredCount}/{event.maxParticipants})
                </option>
              ))}
            </select>
          )
        }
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

      {loadingEvents ? (
        <div className="cc-card py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          <p className="text-sm text-slate-500">Loading events...</p>
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No events created yet"
          description="Create a college event first to begin collecting student registrations."
        />
      ) : loadingRegs ? (
        <div className="cc-card py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          <p className="text-sm text-slate-500">Loading registrations...</p>
        </div>
      ) : !details || details.registrations.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No registrations yet"
          description={`No students have registered for "${details?.event?.title || 'this event'}" yet.`}
        />
      ) : (
        <div className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <Card padding="sm">
              <p className="text-xs font-medium text-slate-500">Active Registered</p>
              <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                {details.summary.registeredCount}
              </p>
            </Card>
            <Card padding="sm">
              <p className="text-xs font-medium text-slate-500">Spots Remaining</p>
              <p className="mt-1 text-2xl font-bold text-brand-700 tabular-nums">
                {details.summary.spotsLeft}
              </p>
            </Card>
            <Card padding="sm">
              <p className="text-xs font-medium text-slate-500">Cancelled</p>
              <p className="mt-1 text-2xl font-bold text-slate-600 tabular-nums">
                {details.summary.cancelledCount}
              </p>
            </Card>
          </div>

          <div className="cc-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-surface-border bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4">Student</th>
                    <th className="py-3.5 px-4">College / Branch</th>
                    <th className="py-3.5 px-4">Year of Study</th>
                    <th className="py-3.5 px-4">Grad Year</th>
                    <th className="py-3.5 px-4">Registered On</th>
                    <th className="py-3.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border text-sm">
                  {details.registrations.map((reg) => (
                    <tr key={reg._id} className="hover:bg-surface-subtle/70">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">
                          {reg.student?.name || 'Unknown Student'}
                        </div>
                        <div className="text-xs text-slate-500">{reg.student?.email || '—'}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {[reg.student?.college, reg.student?.branch].filter(Boolean).join(' · ') ||
                          '—'}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {reg.student?.currentYearOfStudy ? (
                          <Badge variant="brand">{reg.student.currentYearOfStudy}</Badge>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs tabular-nums text-slate-600">
                        {reg.student?.graduationYear || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-xs tabular-nums text-slate-600">
                        {formatDate(reg.registeredAt)}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge
                          variant={reg.registrationStatus === 'Registered' ? 'success' : 'neutral'}
                          dot={reg.registrationStatus === 'Registered'}
                        >
                          {reg.registrationStatus}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
