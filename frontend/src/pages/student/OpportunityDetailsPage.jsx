import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Building2,
  Calendar,
  ExternalLink,
  MapPin,
  ShieldCheck,
  AlertTriangle,
  AlertCircle,
  Loader2,
  Clock,
  Globe,
} from 'lucide-react';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import opportunityService from '../../services/opportunityService';
import bookmarkService from '../../services/bookmarkService';
import { getErrorMessage } from '../../services/api';
import { CATEGORY_COLOR_MAP } from '../../utils/constants';
import { formatDate, isDeadlineSoon, isSafeExternalUrl } from '../../utils/dateUtils';
import { cn } from '../../utils/cn';

export default function OpportunityDetailsPage() {
  const { id } = useParams();
  const [opportunity, setOpportunity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookmarkLoading, setBookmarkLoading] = useState(false);
  const [actionError, setActionError] = useState('');

  const fetchDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await opportunityService.getById(id);
      setOpportunity(response.opportunity);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load opportunity details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  const handleToggleBookmark = async () => {
    if (!opportunity) return;
    setBookmarkLoading(true);
    setActionError('');

    try {
      if (opportunity.isBookmarked) {
        await bookmarkService.remove(opportunity._id);
        setOpportunity((prev) => ({ ...prev, isBookmarked: false }));
      } else {
        await bookmarkService.add(opportunity._id);
        setOpportunity((prev) => ({ ...prev, isBookmarked: true }));
      }
    } catch (err) {
      setActionError(getErrorMessage(err, 'Unable to update bookmark right now.'));
    } finally {
      setBookmarkLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="cc-card py-20 flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
        <p className="text-sm text-slate-500">Loading opportunity details...</p>
      </div>
    );
  }

  if (error || !opportunity) {
    return (
      <div className="space-y-6">
        <Link
          to="/student/opportunities"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Opportunity Hub
        </Link>
        <Card className="py-12 text-center flex flex-col items-center gap-3">
          <AlertCircle className="h-7 w-7 text-rose-600" />
          <h1 className="text-lg font-bold text-slate-900">Opportunity unavailable</h1>
          <p className="text-sm text-slate-500 max-w-md">{error || 'This opportunity was not found.'}</p>
          <Link to="/student/opportunities" className="mt-2">
            <Button variant="secondary">Browse Active Opportunities</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const isExpired = opportunity.isExpired || opportunity.status === 'Expired';
  const closingSoon = !isExpired && isDeadlineSoon(opportunity.deadline, 7);
  const catStyle =
    CATEGORY_COLOR_MAP[opportunity.category] || CATEGORY_COLOR_MAP['Other Opportunities'];
  const safeApplyUrl = isSafeExternalUrl(opportunity.applicationUrl)
    ? opportunity.applicationUrl
    : null;

  return (
    <div className="space-y-6 max-w-5xl">
      <Link
        to="/student/opportunities"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Opportunity Hub
      </Link>

      {/* Expired status warning */}
      {isExpired && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 flex items-start gap-3"
        >
          <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-rose-900">This opportunity has expired</p>
            <p className="text-xs text-rose-800/90 mt-0.5">
              The application deadline passed on {formatDate(opportunity.deadline)}. This record is
              preserved for reference, and external applications may no longer be accepted.
            </p>
          </div>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 flex items-center gap-2 text-xs text-rose-800"
        >
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Main Details */}
        <Card padding="lg" className="lg:col-span-8 space-y-6">
          <div className="flex items-start gap-4">
            <div className="h-14 w-14 rounded-2xl border border-surface-border bg-surface-subtle flex items-center justify-center shrink-0 text-slate-500">
              <Building2 className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap mb-1.5">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                    catStyle.bg,
                    catStyle.text
                  )}
                >
                  <span className={cn('h-1.5 w-1.5 rounded-full', catStyle.dot)} />
                  {opportunity.category}
                </span>
                <Badge variant="neutral">{opportunity.mode}</Badge>
                {isExpired ? (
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
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 leading-snug">
                {opportunity.title}
              </h1>
              <p className="text-sm font-medium text-slate-600 mt-1">{opportunity.organisation}</p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 pt-4 border-t border-surface-border">
            <div className="rounded-xl bg-surface-canvas p-3.5 flex items-center gap-3">
              <MapPin className="h-4 w-4 text-brand-600 shrink-0" />
              <div>
                <p className="text-[11px] font-medium text-slate-500">Location</p>
                <p className="text-sm font-semibold text-slate-900">
                  {opportunity.location || 'Remote'}
                </p>
              </div>
            </div>
            <div className="rounded-xl bg-surface-canvas p-3.5 flex items-center gap-3">
              <Calendar className="h-4 w-4 text-brand-600 shrink-0" />
              <div>
                <p className="text-[11px] font-medium text-slate-500">Application Deadline</p>
                <p
                  className={cn(
                    'text-sm font-semibold tabular-nums',
                    isExpired ? 'text-rose-700' : 'text-slate-900'
                  )}
                >
                  {formatDate(opportunity.deadline)}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <h2 className="text-sm font-semibold text-slate-900">About this opportunity</h2>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {opportunity.description}
            </p>
          </div>
        </Card>

        {/* Action Sidebar */}
        <aside className="lg:col-span-4 space-y-4">
          <Card className="space-y-4">
            {opportunity.stipendOrPrize && (
              <div className="pb-4 border-b border-surface-border">
                <p className="text-xs font-medium text-slate-500">Stipend / Prize</p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {opportunity.stipendOrPrize}
                </p>
              </div>
            )}

            <div className="space-y-2.5">
              {!isExpired && safeApplyUrl ? (
                <a
                  href={safeApplyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  <Button className="w-full" size="lg" iconRight={ExternalLink}>
                    Apply Now
                  </Button>
                </a>
              ) : (
                <Button className="w-full" size="lg" disabled>
                  {isExpired ? 'Applications Closed' : 'Application Link Unavailable'}
                </Button>
              )}

              <Button
                variant={opportunity.isBookmarked ? 'subtle' : 'secondary'}
                className="w-full"
                size="md"
                disabled={bookmarkLoading || (!opportunity.isBookmarked && isExpired)}
                onClick={handleToggleBookmark}
                icon={Bookmark}
              >
                {bookmarkLoading
                  ? 'Updating...'
                  : opportunity.isBookmarked
                  ? 'Bookmarked'
                  : 'Bookmark Opportunity'}
              </Button>
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed flex items-start gap-2 pt-1">
              <Globe className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
              <span>
                External applications open safely in a new tab on the original organiser&apos;s
                website.
              </span>
            </p>
          </Card>

          <Card padding="sm" className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2 text-slate-600">
              <span className="inline-flex items-center gap-1.5 text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Source
              </span>
              <span className="font-semibold text-slate-900">{opportunity.sourceName}</span>
            </div>
            <div className="flex items-center justify-between gap-2 text-slate-600">
              <span className="inline-flex items-center gap-1.5 text-slate-500">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                Last Verified
              </span>
              <span className="font-medium text-slate-700 tabular-nums">
                {formatDate(opportunity.lastVerifiedAt)}
              </span>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
