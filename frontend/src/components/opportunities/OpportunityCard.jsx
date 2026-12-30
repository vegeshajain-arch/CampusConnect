import { Link } from 'react-router-dom';
import {
  Bookmark,
  MapPin,
  Calendar,
  ExternalLink,
  Building2,
  ArrowRight,
  Users,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import Badge from '../common/Badge';
import Button from '../common/Button';
import { CATEGORY_COLOR_MAP } from '../../utils/constants';
import { formatDate, isDeadlineSoon, isSafeExternalUrl } from '../../utils/dateUtils';
import { cn } from '../../utils/cn';

/**
 * Unified Opportunity Card supporting BOTH:
 * - Standard Opportunity records (external apply link + bookmarking)
 * - Campus Workshop Events (prominent CAMPUS EVENT badge, optional banner image, internal Event Details link)
 */
export default function OpportunityCard({
  opportunity,
  onToggleBookmark,
  bookmarkLoading = false,
  compact = false,
  showBookmark = true,
  detailsPath,
}) {
  if (!opportunity) return null;

  const {
    _id,
    title,
    organisation,
    category,
    location,
    mode,
    stipendOrPrize,
    deadline,
    description,
    sourceName,
    status = 'Active',
    isExpired = false,
    isBookmarked = false,
    applicationUrl,
    isCampusEvent = false,
    image = '',
    registeredCount = 0,
    maxParticipants,
    isRegistered = false,
    isFull = false,
  } = opportunity;

  const expired = isExpired || status === 'Expired';
  const closingSoon = !expired && isDeadlineSoon(deadline, 7);
  const catStyle = CATEGORY_COLOR_MAP[category] || CATEGORY_COLOR_MAP['Other Opportunities'];
  const linkTo =
    detailsPath || (isCampusEvent ? `/student/events/${_id}` : `/student/opportunities/${_id}`);
  const safeUrl = !isCampusEvent && isSafeExternalUrl(applicationUrl) ? applicationUrl : null;

  return (
    <div
      className={cn(
        'cc-card-interactive overflow-hidden flex flex-col justify-between',
        isCampusEvent && 'border-violet-200/90 ring-1 ring-sky-500/10'
      )}
    >
      {/* Campus workshop uploaded banner (when available) */}
      {isCampusEvent && image && !compact && (
        <Link to={linkTo} className="block h-36 w-full overflow-hidden bg-indigo-900 border-b border-surface-border">
          <img
            src={image}
            alt={title}
            className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
          />
        </Link>
      )}

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          {/* Top badge strip */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              {isCampusEvent && (
                <Badge variant="teal">
                  <Sparkles className="h-3 w-3" />
                  CAMPUS EVENT
                </Badge>
              )}
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                  catStyle.bg,
                  catStyle.text
                )}
              >
                <span className={cn('h-1.5 w-1.5 rounded-full', catStyle.dot)} />
                {category}
              </span>
              {mode && <Badge variant="neutral">{mode}</Badge>}
            </div>

            {isCampusEvent ? (
              isRegistered ? (
                <Badge variant="success">
                  <CheckCircle2 className="h-3 w-3" />
                  Registered
                </Badge>
              ) : null
            ) : (
              showBookmark && (
                <button
                  type="button"
                  disabled={bookmarkLoading || (!isBookmarked && expired)}
                  onClick={() => onToggleBookmark?.(opportunity)}
                  aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark opportunity'}
                  title={
                    !isBookmarked && expired
                      ? 'Expired opportunities cannot be bookmarked'
                      : isBookmarked
                      ? 'Remove bookmark'
                      : 'Save for later'
                  }
                  className={cn(
                    'p-2 rounded-lg border transition-colors shrink-0 disabled:opacity-45 disabled:cursor-not-allowed',
                    isBookmarked
                      ? 'border-sky-300 bg-violet-50 text-violet-700 hover:bg-violet-100'
                      : 'border-surface-border bg-white text-slate-400 hover:text-indigo-800 hover:border-indigo-200'
                  )}
                >
                  <Bookmark className={cn('h-4 w-4', isBookmarked && 'fill-current')} />
                </button>
              )
            )}
          </div>

          {/* Title & Org */}
          <div className="flex items-start gap-3">
            <div
              className={cn(
                'h-10 w-10 rounded-xl border flex items-center justify-center shrink-0',
                isCampusEvent
                  ? 'bg-indigo-900 border-indigo-800 text-sky-300'
                  : 'bg-surface-subtle border-surface-border text-indigo-700'
              )}
            >
              <Building2 className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <Link
                to={linkTo}
                className="font-display text-[15px] font-bold text-charcoal hover:text-violet-700 leading-snug line-clamp-2 transition-colors"
              >
                {title}
              </Link>
              <p className="text-xs font-medium text-slate-500 mt-0.5 truncate">{organisation}</p>
            </div>
          </div>

          {!compact && description && (
            <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">{description}</p>
          )}
        </div>

        {/* Metadata & Footer */}
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
            {location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                {location}
              </span>
            )}
            {deadline && (
              <span
                className={cn(
                  'inline-flex items-center gap-1 tabular-nums',
                  expired
                    ? 'text-rose-600 font-semibold'
                    : closingSoon
                    ? 'text-amber-700 font-semibold'
                    : ''
                )}
              >
                <Calendar className="h-3.5 w-3.5 opacity-80" />
                {expired ? `Closed ${formatDate(deadline)}` : `Due ${formatDate(deadline)}`}
              </span>
            )}
            {isCampusEvent && maxParticipants && (
              <span className={cn('inline-flex items-center gap-1 tabular-nums', isFull && 'text-rose-600 font-semibold')}>
                <Users className="h-3.5 w-3.5 text-slate-400" />
                {registeredCount}/{maxParticipants}
              </span>
            )}
            {!isCampusEvent && stipendOrPrize && (
              <span className="font-semibold text-indigo-800">{stipendOrPrize}</span>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-3 border-t border-surface-border">
            <div className="flex items-center gap-2 min-w-0">
              {expired ? (
                <Badge variant="danger" dot>
                  Expired
                </Badge>
              ) : closingSoon ? (
                <Badge variant="warning" dot>
                  Closing Soon
                </Badge>
              ) : (
                <Badge variant="success" dot>
                  Open
                </Badge>
              )}
              {sourceName && (
                <span className="text-[11px] text-slate-400 truncate">via {sourceName}</span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isCampusEvent ? (
                <Link to={linkTo}>
                  <Button variant={isRegistered ? 'secondary' : 'primary'} size="sm" iconRight={ArrowRight}>
                    {isRegistered ? 'View Event' : 'Register'}
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to={linkTo}>
                    <Button variant="secondary" size="sm">
                      Details
                    </Button>
                  </Link>
                  {!expired && safeUrl && (
                    <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                      <Button variant="navy" size="sm" iconRight={ExternalLink}>
                        Apply
                      </Button>
                    </a>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
