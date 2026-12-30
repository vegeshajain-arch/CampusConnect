import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Compass,
  Search,
  MapPin,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import OpportunityCard from '../../components/opportunities/OpportunityCard';
import opportunityService from '../../services/opportunityService';
import bookmarkService from '../../services/bookmarkService';
import eventService from '../../services/eventService';
import { getErrorMessage } from '../../services/api';
import { OPPORTUNITY_CATEGORIES, OPPORTUNITY_MODES } from '../../utils/constants';
import { cn } from '../../utils/cn';

const PAGE_LIMIT = 8;

const mapWorkshopEventToCardItem = (event) => ({
  _id: event._id,
  isCampusEvent: true,
  title: event.title,
  organisation: event.organizer || 'Campus Organiser',
  description: event.description,
  category: 'Workshops',
  location: event.venue || 'Campus',
  mode: 'Offline',
  deadline: event.registrationDeadline,
  createdAt: event.createdAt,
  image: event.image || '',
  registeredCount: event.registeredCount || 0,
  maxParticipants: event.maxParticipants,
  spotsLeft: event.spotsLeft,
  isFull: event.isFull,
  isRegistered: event.isRegistered,
  isRegistrationOpen: event.isRegistrationOpen,
  status: event.deadlinePassed ? 'Expired' : 'Active',
  isExpired: Boolean(event.deadlinePassed || event.status !== 'Upcoming'),
  sourceName: 'Campus Event',
});

export default function OpportunityHubPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category');

  const [selectedCategories, setSelectedCategories] = useState(
    initialCategory && OPPORTUNITY_CATEGORIES.includes(initialCategory) ? [initialCategory] : []
  );
  const [selectedModes, setSelectedModes] = useState([]);
  const [sortBy, setSortBy] = useState('newest');
  const [queryInput, setQueryInput] = useState('');
  const [locationInput, setLocationInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [appliedLocation, setAppliedLocation] = useState('');
  const [page, setPage] = useState(1);

  const [opportunities, setOpportunities] = useState([]);
  const [campusWorkshops, setCampusWorkshops] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [bookmarkPendingId, setBookmarkPendingId] = useState(null);

  const shouldIncludeWorkshops = useMemo(() => {
    const categoryAllows =
      selectedCategories.length === 0 || selectedCategories.includes('Workshops');
    const modeAllows = selectedModes.length === 0 || selectedModes.includes('Offline');
    return categoryAllows && modeAllows;
  }, [selectedCategories, selectedModes]);

  const fetchFeed = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const oppPromise = opportunityService.list({
        page,
        limit: PAGE_LIMIT,
        search: appliedSearch,
        location: appliedLocation,
        category: selectedCategories.join(','),
        mode: selectedModes.join(','),
        sort: sortBy,
      });

      const workshopPromise =
        shouldIncludeWorkshops && page === 1
          ? eventService
              .list({
                category: 'Workshop',
                status: 'Upcoming',
                search: appliedSearch,
              })
              .catch(() => ({ events: [] }))
          : Promise.resolve({ events: [] });

      const [oppRes, eventRes] = await Promise.all([oppPromise, workshopPromise]);

      const rawWorkshops = (eventRes.events || [])
        .filter((ev) => !ev.deadlinePassed)
        .filter((ev) => {
          if (!appliedLocation) return true;
          return (ev.venue || '').toLowerCase().includes(appliedLocation.toLowerCase());
        })
        .map(mapWorkshopEventToCardItem);

      setOpportunities(oppRes.opportunities || []);
      setCampusWorkshops(rawWorkshops);
      setPagination(
        oppRes.pagination || {
          page: 1,
          total: 0,
          totalPages: 1,
          hasNextPage: false,
          hasPrevPage: false,
        }
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load opportunities right now.'));
    } finally {
      setLoading(false);
    }
  }, [
    page,
    appliedSearch,
    appliedLocation,
    selectedCategories,
    selectedModes,
    sortBy,
    shouldIncludeWorkshops,
  ]);

  useEffect(() => {
    fetchFeed();
  }, [fetchFeed]);

  // Unified presentation merging campus workshops with MongoDB opportunities
  const unifiedItems = useMemo(() => {
    const merged = [...(page === 1 ? campusWorkshops : []), ...opportunities];
    merged.sort((a, b) => {
      if (sortBy === 'deadline') {
        return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    return merged;
  }, [campusWorkshops, opportunities, page, sortBy]);

  const totalVisibleCount = pagination.total + campusWorkshops.length;

  const selectCategoryChip = (category) => {
    if (!category) {
      setSelectedCategories([]);
      setSearchParams({});
    } else {
      setSelectedCategories((prev) => {
        const next = prev.includes(category) ? prev.filter((c) => c !== category) : [category];
        if (next.length === 1) {
          setSearchParams({ category: next[0] });
        } else {
          setSearchParams({});
        }
        return next;
      });
    }
    setPage(1);
  };

  const toggleMode = (mode) => {
    setSelectedModes((prev) =>
      prev.includes(mode) ? prev.filter((m) => m !== mode) : [...prev, mode]
    );
    setPage(1);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setAppliedSearch(queryInput.trim());
    setAppliedLocation(locationInput.trim());
    setPage(1);
  };

  const resetFilters = () => {
    setSelectedCategories([]);
    setSelectedModes([]);
    setSortBy('newest');
    setQueryInput('');
    setLocationInput('');
    setAppliedSearch('');
    setAppliedLocation('');
    setSearchParams({});
    setPage(1);
  };

  const handleToggleBookmark = async (opportunity) => {
    if (opportunity.isCampusEvent) return;
    setBookmarkPendingId(opportunity._id);
    setActionMessage('');

    try {
      if (opportunity.isBookmarked) {
        await bookmarkService.remove(opportunity._id);
        setOpportunities((prev) =>
          prev.map((item) =>
            item._id === opportunity._id ? { ...item, isBookmarked: false } : item
          )
        );
      } else {
        await bookmarkService.add(opportunity._id);
        setOpportunities((prev) =>
          prev.map((item) =>
            item._id === opportunity._id ? { ...item, isBookmarked: true } : item
          )
        );
      }
    } catch (err) {
      setActionMessage(getErrorMessage(err, 'Unable to update bookmark right now.'));
    } finally {
      setBookmarkPendingId(null);
    }
  };

  const hasActiveFilters =
    selectedCategories.length > 0 ||
    selectedModes.length > 0 ||
    Boolean(appliedSearch) ||
    Boolean(appliedLocation);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Opportunity Hub"
        subtitle="Explore internships, scholarships, hackathons, competitions, and campus workshops in one feed."
        badge={
          <Badge variant="brand" dot>
            {loading ? 'Loading...' : `${totalVisibleCount} Open`}
          </Badge>
        }
      />

      {/* Unified Search + Location + Mode Bar */}
      <div className="cc-card p-3 sm:p-4 space-y-4">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Search internships, workshops, hackathons, or organisations..."
              className="cc-input pl-10"
            />
          </div>
          <div className="relative md:w-52">
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={locationInput}
              onChange={(e) => setLocationInput(e.target.value)}
              placeholder="Location / Venue"
              className="cc-input pl-10"
            />
          </div>
          <Button type="submit" variant="navy" size="md">
            Search Hub
          </Button>
        </form>

        {/* Horizontal Category Chip Ribbon */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => selectCategoryChip(null)}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-xs font-semibold border whitespace-nowrap transition-all',
              selectedCategories.length === 0
                ? 'bg-indigo-900 text-white border-indigo-900'
                : 'bg-surface-canvas text-slate-700 border-surface-border hover:border-sky-400 hover:bg-white'
            )}
          >
            All Categories
          </button>
          {OPPORTUNITY_CATEGORIES.map((category) => {
            const active = selectedCategories.includes(category);
            return (
              <button
                key={category}
                type="button"
                onClick={() => selectCategoryChip(category)}
                className={cn(
                  'rounded-full px-3.5 py-1.5 text-xs font-semibold border whitespace-nowrap transition-all',
                  active
                    ? 'bg-violet-600 text-white border-violet-600 shadow-soft'
                    : 'bg-surface-canvas text-slate-700 border-surface-border hover:border-sky-400 hover:bg-white'
                )}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Mode Filters & Sort Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-surface-border">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 mr-1">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Mode:
            </span>
            {OPPORTUNITY_MODES.map((mode) => {
              const active = selectedModes.includes(mode);
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => toggleMode(mode)}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-xs font-semibold border transition-colors',
                    active
                      ? 'bg-indigo-50 border-indigo-300 text-charcoal'
                      : 'bg-white border-surface-border text-slate-600 hover:text-charcoal'
                  )}
                >
                  {mode}
                </button>
              );
            })}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="ml-2 text-xs font-semibold text-violet-700 hover:text-violet-800 underline underline-offset-2"
              >
                Reset all
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="sortOpportunities" className="text-xs font-medium text-slate-500">
              Sort:
            </label>
            <select
              id="sortOpportunities"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-surface-border bg-white px-3 py-1.5 text-xs font-semibold text-indigo-800 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-sky-500/15"
            >
              <option value="newest">Newest Added</option>
              <option value="deadline">Upcoming Deadline</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          {loading
            ? 'Loading active opportunities and campus workshops...'
            : `Showing ${unifiedItems.length} result${unifiedItems.length === 1 ? '' : 's'}${
                campusWorkshops.length > 0
                  ? ` (includes ${campusWorkshops.length} campus workshop${
                      campusWorkshops.length === 1 ? '' : 's'
                    })`
                  : ''
              }`}
        </span>
      </div>

      {actionMessage && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 flex items-center gap-2.5 text-xs text-rose-800"
        >
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          <span>{actionMessage}</span>
        </div>
      )}

      {loading ? (
        <div className="cc-card py-20 flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-violet-600" />
          <p className="text-sm text-slate-500">Loading Opportunity Hub...</p>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="cc-card p-8 flex flex-col items-center justify-center text-center gap-3 border-rose-200"
        >
          <AlertCircle className="h-6 w-6 text-rose-600" />
          <p className="text-sm font-semibold text-charcoal">Could not load opportunities</p>
          <p className="text-xs text-slate-500 max-w-sm">{error}</p>
          <Button variant="secondary" size="sm" onClick={fetchFeed}>
            Try Again
          </Button>
        </div>
      ) : unifiedItems.length === 0 ? (
        <EmptyState
          icon={Compass}
          title={
            hasActiveFilters
              ? 'No matching opportunities found'
              : 'No active opportunities available yet'
          }
          description={
            hasActiveFilters
              ? 'Try clearing your search or selecting a different category or mode filter.'
              : 'Admin-curated opportunities, campus workshops, and synced competitions will appear here.'
          }
          actionLabel={hasActiveFilters ? 'Reset Filters' : undefined}
          onAction={hasActiveFilters ? resetFilters : undefined}
        />
      ) : (
        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-5">
            {unifiedItems.map((item) => (
              <OpportunityCard
                key={`${item.isCampusEvent ? 'evt' : 'opp'}-${item._id}`}
                opportunity={item}
                onToggleBookmark={handleToggleBookmark}
                bookmarkLoading={bookmarkPendingId === item._id}
              />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="pt-2 flex items-center justify-between gap-4">
              <p className="text-xs text-slate-500 tabular-nums">
                Page {pagination.page} of {pagination.totalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  icon={ChevronLeft}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!pagination.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                  iconRight={ChevronRight}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
