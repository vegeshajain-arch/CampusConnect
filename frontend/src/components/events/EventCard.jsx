import { Link } from 'react-router-dom';
import { CalendarDays, MapPin, Users, CheckCircle2, Clock } from 'lucide-react';
import Badge from '../common/Badge';

const formatDayMonth = (value) => {
  if (!value) return { day: '—', month: '' };
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { day: '—', month: '' };
  return {
    day: date.toLocaleDateString('en-IN', { day: '2-digit' }),
    month: date.toLocaleDateString('en-IN', { month: 'short' }).toUpperCase(),
  };
};

/**
 * Editorial University Poster EventCard with floating date badge and seat progress bar.
 */
export default function EventCard({ event, to }) {
  if (!event) return null;

  const {
    _id,
    title,
    eventDate,
    startTime,
    venue,
    category,
    status = 'Upcoming',
    image,
    organizer,
    registeredCount = 0,
    maxParticipants,
    isFull = false,
    isRegistered = false,
  } = event;

  const statusVariant =
    status === 'Upcoming'
      ? 'success'
      : status === 'Ongoing'
      ? 'warning'
      : status === 'Cancelled'
      ? 'danger'
      : 'neutral';
  const linkTo = to || `/student/events/${_id}`;
  const { day, month } = formatDayMonth(eventDate);
  const fillPercent =
    maxParticipants > 0 ? Math.min(100, Math.round((registeredCount / maxParticipants) * 100)) : 0;

  return (
    <Link
      to={linkTo}
      className="cc-card-interactive overflow-hidden text-left w-full flex flex-col group"
    >
      {/* Poster Banner */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-indigo-900">
        {image ? (
          <img
            src={image}
            alt={title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="h-full w-full campus-grid-bg flex flex-col items-center justify-center p-4 text-center">
            <CalendarDays className="h-8 w-8 text-sky-300/80 mb-1.5" />
            <span className="text-[11px] font-semibold uppercase tracking-widest text-indigo-100">
              {category || 'Campus Event'}
            </span>
          </div>
        )}

        {/* Floating Calendar Date Badge */}
        <div className="absolute top-3 right-3 rounded-xl bg-white/95 backdrop-blur-sm shadow-card px-2.5 py-1.5 text-center min-w-[46px]">
          <p className="font-display text-sm font-extrabold leading-none text-charcoal tabular-nums">
            {day}
          </p>
          <p className="text-[9px] font-bold tracking-wider text-violet-700 mt-0.5">{month}</p>
        </div>

        {/* Registration Pill */}
        {isRegistered && (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-violet-600/95 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
            <CheckCircle2 className="h-3 w-3" />
            Registered
          </span>
        )}
      </div>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            {category && <Badge variant="brand">{category}</Badge>}
            <Badge variant={statusVariant} dot={status === 'Upcoming' || status === 'Ongoing'}>
              {status}
            </Badge>
          </div>

          <h3 className="font-display text-base font-bold text-charcoal group-hover:text-violet-700 transition-colors leading-snug line-clamp-2">
            {title}
          </h3>

          <div className="space-y-1.5 text-xs text-slate-500">
            {startTime && (
              <p className="flex items-center gap-1.5 tabular-nums">
                <Clock className="h-3.5 w-3.5 text-violet-600 shrink-0" />
                <span>{startTime}</span>
              </p>
            )}
            <p className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-violet-600 shrink-0" />
              <span className="truncate">{venue}</span>
            </p>
          </div>
        </div>

        {/* Seat Progress & Organizer */}
        <div className="space-y-2.5 pt-3 border-t border-surface-border">
          {maxParticipants && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] tabular-nums">
                <span className="inline-flex items-center gap-1 text-slate-500 font-medium">
                  <Users className="h-3 w-3" />
                  {registeredCount} / {maxParticipants} seats
                </span>
                <span className={isFull ? 'text-rose-600 font-semibold' : 'text-violet-700 font-semibold'}>
                  {isFull ? 'Full' : `${maxParticipants - registeredCount} left`}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-surface-muted overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${isFull ? 'bg-rose-500' : 'bg-violet-600'}`}
                  style={{ width: `${fillPercent}%` }}
                />
              </div>
            </div>
          )}
          {organizer && (
            <p className="text-[11px] font-medium text-slate-400 truncate">Hosted by {organizer}</p>
          )}
        </div>
      </div>
    </Link>
  );
}
