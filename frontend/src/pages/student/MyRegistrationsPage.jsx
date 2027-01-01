import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TicketCheck,
  CalendarDays,
  Clock,
  MapPin,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import eventService from '../../services/eventService';
import { getErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/dateUtils';

export default function MyRegistrationsPage() {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const fetchRegistrations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await eventService.getRegistered();
      setRegistrations(response.registrations || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load your event registrations.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRegistrations();
  }, [fetchRegistrations]);

  const handleCancel = async (eventId) => {
    setBusyId(eventId);
    setError('');
    try {
      await eventService.cancelRegistration(eventId);
      setRegistrations((prev) => prev.filter((item) => item.event?._id !== eventId));
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to cancel registration.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Registrations"
        subtitle="Manage your upcoming and past campus event registrations."
        badge={
          <Badge variant="brand" dot>
            {loading ? 'Loading...' : `${registrations.length} Registered`}
          </Badge>
        }
        actions={
          <Link to="/student/events">
            <Button variant="secondary" icon={CalendarDays}>
              Browse Events
            </Button>
          </Link>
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
          <Button variant="ghost" size="sm" onClick={fetchRegistrations}>
            Retry
          </Button>
        </div>
      )}

      {loading ? (
        <div className="cc-card py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          <p className="text-sm text-slate-500">Loading your registrations...</p>
        </div>
      ) : registrations.length === 0 ? (
        <EmptyState
          icon={TicketCheck}
          title="No event registrations yet"
          description="Explore upcoming workshops, seminars, hackathons, and fests to reserve your seat."
          secondaryAction={
            <Link to="/student/events">
              <Button icon={CalendarDays}>Explore Campus Events</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {registrations.map((reg) => {
            const event = reg.event;
            const statusVariant =
              event.status === 'Upcoming'
                ? 'success'
                : event.status === 'Ongoing'
                ? 'warning'
                : event.status === 'Cancelled'
                ? 'danger'
                : 'neutral';

            return (
              <Card
                key={reg._id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link
                      to={`/student/events/${event._id}`}
                      className="text-base font-semibold text-slate-900 hover:text-brand-700"
                    >
                      {event.title}
                    </Link>
                    <Badge variant="brand">{event.category}</Badge>
                    <Badge
                      variant={statusVariant}
                      dot={event.status === 'Upcoming' || event.status === 'Ongoing'}
                    >
                      {event.status}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                      {formatDate(event.eventDate)}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {event.startTime} – {event.endTime}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {event.venue}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 tabular-nums">
                    Registered on {formatDate(reg.registeredAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link to={`/student/events/${event._id}`}>
                    <Button variant="secondary" size="sm">
                      View Details
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busyId === event._id}
                    onClick={() => handleCancel(event._id)}
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  >
                    {busyId === event._id ? 'Cancelling...' : 'Cancel'}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
