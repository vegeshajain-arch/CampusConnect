import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  MapPin,
  Users,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Loader2,
  Image as ImageIcon,
  UserCheck,
} from 'lucide-react';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import eventService from '../../services/eventService';
import { getErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/dateUtils';

export default function EventDetailsPage() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const fetchEvent = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await eventService.getById(id);
      setEvent(response.event);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load event details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchEvent();
  }, [fetchEvent]);

  const handleRegister = async () => {
    setActionLoading(true);
    setFeedback({ type: '', message: '' });
    try {
      await eventService.register(id);
      setFeedback({ type: 'success', message: 'You are now registered for this event!' });
      await fetchEvent();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: getErrorMessage(err, 'Unable to register for this event.'),
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    setActionLoading(true);
    setFeedback({ type: '', message: '' });
    try {
      await eventService.cancelRegistration(id);
      setFeedback({ type: 'success', message: 'Your registration has been cancelled.' });
      await fetchEvent();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: getErrorMessage(err, 'Unable to cancel registration.'),
      });
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="cc-card py-20 flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
        <p className="text-sm text-slate-500">Loading event details...</p>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="space-y-6">
        <Link
          to="/student/events"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Campus Events
        </Link>
        <Card className="py-12 text-center flex flex-col items-center gap-3">
          <AlertCircle className="h-7 w-7 text-rose-600" />
          <h1 className="text-lg font-bold text-slate-900">Event unavailable</h1>
          <p className="text-sm text-slate-500 max-w-md">{error || 'This event was not found.'}</p>
        </Card>
      </div>
    );
  }

  const statusVariant =
    event.status === 'Upcoming'
      ? 'success'
      : event.status === 'Ongoing'
      ? 'warning'
      : event.status === 'Cancelled'
      ? 'danger'
      : 'neutral';
  const fillPercent = Math.min(
    100,
    event.maxParticipants > 0
      ? Math.round((event.registeredCount / event.maxParticipants) * 100)
      : 0
  );

  return (
    <div className="space-y-6 max-w-5xl">
      <Link
        to="/student/events"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Campus Events
      </Link>

      {event.status === 'Cancelled' && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 flex items-start gap-3"
        >
          <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-rose-900">This event has been cancelled</p>
            <p className="text-xs text-rose-800/90 mt-0.5">
              Registrations are no longer accepted for this event.
            </p>
          </div>
        </div>
      )}

      {feedback.message && (
        <div
          role="alert"
          className={`rounded-xl border px-4 py-3 flex items-center gap-2.5 text-xs ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <Card padding="none" className="lg:col-span-8 overflow-hidden">
          <div className="aspect-[16/7] w-full bg-indigo-900 border-b border-surface-border flex items-center justify-center overflow-hidden">
            {event.image ? (
              <img src={event.image} alt={event.title} className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full campus-grid-bg flex flex-col items-center justify-center gap-2 text-indigo-100">
                <ImageIcon className="h-10 w-10 text-sky-300/70" />
                <span className="text-xs font-semibold uppercase tracking-widest">
                  {event.category || 'Campus Event'}
                </span>
              </div>
            )}
          </div>

          <div className="p-6 space-y-6">
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <Badge variant="brand">{event.category}</Badge>
                <Badge
                  variant={statusVariant}
                  dot={event.status === 'Upcoming' || event.status === 'Ongoing'}
                >
                  {event.status}
                </Badge>
                {event.isRegistered && (
                  <Badge variant="brand" dot>
                    Registered
                  </Badge>
                )}
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">{event.title}</h1>
              <p className="text-sm font-medium text-slate-500 mt-1">
                Organised by {event.organizer}
              </p>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div className="rounded-xl bg-surface-canvas p-3.5">
                <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5 text-brand-600" />
                  Event Date
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
                  {formatDate(event.eventDate)}
                </p>
              </div>
              <div className="rounded-xl bg-surface-canvas p-3.5">
                <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-brand-600" />
                  Time
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
                  {event.startTime} – {event.endTime}
                </p>
              </div>
              <div className="rounded-xl bg-surface-canvas p-3.5">
                <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-brand-600" />
                  Venue
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900 truncate">{event.venue}</p>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-surface-border">
              <h2 className="text-sm font-semibold text-slate-900">About this event</h2>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {event.description}
              </p>
            </div>
          </div>
        </Card>

        <aside className="lg:col-span-4 space-y-4">
          <Card className="space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-500 flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  Participant Seats
                </span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {event.registeredCount} / {event.maxParticipants}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-surface-muted overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    event.isFull ? 'bg-rose-500' : 'bg-brand-600'
                  }`}
                  style={{ width: `${fillPercent}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {event.isFull
                  ? 'Event is currently full.'
                  : `${event.spotsLeft} seat${event.spotsLeft === 1 ? '' : 's'} remaining.`}
              </p>
            </div>

            <div className="pt-3 border-t border-surface-border text-xs flex items-center justify-between">
              <span className="text-slate-500">Registration Deadline</span>
              <span
                className={`font-semibold tabular-nums ${
                  event.deadlinePassed ? 'text-rose-600' : 'text-slate-900'
                }`}
              >
                {formatDate(event.registrationDeadline)}
              </span>
            </div>

            {event.isRegistered ? (
              <div className="space-y-2.5">
                <div className="rounded-xl bg-brand-50 border border-brand-100 p-3 flex items-center gap-2 text-xs font-semibold text-brand-800">
                  <UserCheck className="h-4 w-4 text-brand-600 shrink-0" />
                  You are registered for this event
                </div>
                <Button
                  variant="secondary"
                  className="w-full text-rose-700 hover:bg-rose-50 hover:border-rose-200"
                  disabled={actionLoading}
                  onClick={handleCancel}
                >
                  {actionLoading ? 'Cancelling...' : 'Cancel Registration'}
                </Button>
              </div>
            ) : event.isRegistrationOpen ? (
              <Button
                className="w-full"
                size="lg"
                disabled={actionLoading}
                onClick={handleRegister}
              >
                {actionLoading ? 'Registering...' : 'Register Now'}
              </Button>
            ) : (
              <Button className="w-full" size="lg" disabled>
                {event.status === 'Cancelled'
                  ? 'Event Cancelled'
                  : event.status === 'Completed'
                  ? 'Event Completed'
                  : event.status === 'Ongoing'
                  ? 'Event In Progress'
                  : event.deadlinePassed
                  ? 'Registration Closed'
                  : event.isFull
                  ? 'Event Full'
                  : 'Unavailable'}
              </Button>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
