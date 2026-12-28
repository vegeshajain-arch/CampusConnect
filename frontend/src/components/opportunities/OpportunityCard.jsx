import { Link } from 'react-router-dom';
import { Bookmark, MapPin, Calendar, ExternalLink, Building2, ArrowRight } from 'lucide-react';
import Badge from '../common/Badge';
import Button from '../common/Button';
import { CATEGORY_COLOR_MAP } from '../../utils/constants';
import { formatDate, isDeadlineSoon, isSafeExternalUrl } from '../../utils/dateUtils';
import { cn } from '../../utils/cn';

/**
 * Reusable OpportunityCard component (inspired by Reference 2).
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
  } = opportunity;

  const expired = isExpired || status === 'Expired';
  const closingSoon = !expired && isDeadlineSoon(deadline, 7);
  const catStyle = CATEGORY_COLOR_MAP[category] || CATEGORY_COLOR_MAP['Other Opportunities'];
  const linkTo = detailsPath || `/student/opportunities/${_id}`;
  const safeUrl = isSafeExternalUrl(applicationUrl) ? applicationUrl : null;

  return (
    <div className="cc-card-interactive p-5 flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="h-11 w-11 rounded-xl border border-surface-border bg-surface-subtle flex items-center justify-center shrink-0 text-slate-500">
            <Building2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Link
                to={linkTo}
                className="text-[15px] font-semibold text-slate-900 hover:text-brand-700 leading-snug transition-colors"
              >
                {title}
              </Link>
              {expired ? (
                <Badge variant="danger" dot>
                  Expired
                </Badge>
              ) : closingSoon ? (
                <Badge variant="warning" dot>
                  Closing soon
                </Badge>
              ) : (
                <Badge variant="success" dot>
                  Active
                </Badge>
              )}
            </div>
            <p className="text-xs font-medium text-slate-500 mt-0.5 truncate">{organisation}</p>
          </div>
        </div>

        {showBookmark && (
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
                ? 'border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100'
                : 'border-surface-border bg-white text-slate-400 hover:text-slate-700 hover:border-slate-300'
            )}
          >
            <Bookmark className={cn('h-4 w-4', isBookmarked && 'fill-current')} />
          </button>
        )}
      </div>

      {!compact && description && (
        <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">{description}</p>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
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
              expired ? 'text-rose-600 font-medium' : closingSoon ? 'text-amber-700 font-medium' : ''
            )}
          >
            <Calendar className="h-3.5 w-3.5 opacity-80" />
            {expired ? `Closed ${formatDate(deadline)}` : `Due ${formatDate(deadline)}`}
          </span>
        )}
        {stipendOrPrize && (
          <span className="font-semibold text-slate-700">{stipendOrPrize}</span>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-surface-border">
        <div className="flex items-center gap-2 flex-wrap">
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
          {sourceName && (
            <span className="text-[11px] text-slate-400">via {sourceName}</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Link to={linkTo}>
            <Button variant="secondary" size="sm" iconRight={ArrowRight}>
              Details
            </Button>
          </Link>
          {!expired && safeUrl && (
            <a href={safeUrl} target="_blank" rel="noopener noreferrer">
              <Button variant="primary" size="sm" iconRight={ExternalLink}>
                Apply Now
              </Button>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
