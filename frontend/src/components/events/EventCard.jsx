import { Link } from 'react-router-dom';
import { CalendarDays, MapPin, Image as ImageIcon, Users, CheckCircle2 } from 'lucide-react';
import Badge from '../common/Badge';
import { formatDate } from '../../utils/dateUtils';

/**
 * Reusable EventCard component (inspired by Reference 3).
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
    status === 'Upcoming' ? 'success' : status === 'Cancelled' ? 'danger' : 'neutral';
  const statusLabel = status === 'Upcoming' ? 'Upcoming' : status;
  const linkTo = to || `/student/events/${_id}`;

  return (
    <Link
      to={linkTo}
      className="cc-card-interactive p-3.5 text-left w-full flex flex-col gap-3.5 group"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-surface-muted border border-surface-border flex items-center justify-center">
        {image ? (
          <img
            src={image}
            alt={title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <ImageIcon className="h-8 w-8 text-slate-300" />
        )}
        {isRegistered && (
          <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-brand-600/95 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
            <CheckCircle2 className="h-3 w-3" />
            Registered
          </span>
        )}
      </div>

      <div className="px-1 pb-1 space-y-2.5 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-[15px] font-semibold text-slate-900 group-hover:text-brand-700 transition-colors leading-snug line-clamp-1">
              {title}
            </h3>
            <Badge variant={statusVariant} dot={status === 'Upcoming'}>
              {statusLabel}
            </Badge>
          </div>
          <div className="mt-2 space-y-1.5 text-xs text-slate-500">
            <p className="flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span className="truncate tabular-nums">
                {formatDate(eventDate)}
                {startTime ? ` · ${startTime}` : ''}
              </span>
            </p>
            <p className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{venue}</span>
            </p>
            {maxParticipants && (
              <p className="flex items-center gap-1.5 tabular-nums">
                <Users className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span className={isFull ? 'text-rose-600 font-semibold' : ''}>
                  {registeredCount}/{maxParticipants} filled
                  {isFull ? ' · Full' : ''}
                </span>
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-surface-border">
          {category && <Badge variant="brand">{category}</Badge>}
          {organizer && <span className="text-[11px] text-slate-400 truncate">{organizer}</span>}
        </div>
      </div>
    </Link>
  );
}
