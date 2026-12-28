import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Compass,
  Filter,
  Search,
  MapPin,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import OpportunityCard from '../../components/opportunities/OpportunityCard';
import opportunityService from '../../services/opportunityService';
import bookmarkService from '../../services/bookmarkService';
import { getErrorMessage } from '../../services/api';
import { OPPORTUNITY_CATEGORIES, OPPORTUNITY_MODES } from '../../utils/constants';

const PAGE_LIMIT = 9;

export default function OpportunityHubPage() {
  const [searchParams] = useSearchParams();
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

  const fetchOpportunities = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await opportunityService.list({
        page,
        limit: PAGE_LIMIT,
        search: appliedSearch,
        location: appliedLocation,
        category: selectedCategories.join(','),
        mode: selectedModes.join(','),
        sort: sortBy,
      });

      setOpportunities(response.opportunities || []);
      setPagination(
        response.pagination || {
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
  }, [page, appliedSearch, appliedLocation, selectedCategories, selectedModes, sortBy]);

  useEffect(() => {
    fetchOpportunities();
  }, [fetchOpportunities]);

  const toggleItem = (list, setList, value) => {
    setList(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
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
    setPage(1);
  };

  const handleToggleBookmark = async (opportunity) => {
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
        subtitle="Discover active internships, hackathons, coding contests, case competitions, scholarships, and workshops."
        badge={
          <Badge variant="brand" dot>
            {loading ? 'Loading...' : `${pagination.total} Active`}
          </Badge>
        }
      />

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Filter Sidebar */}
        <aside className="lg:col-span-3 cc-card p-5 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Filter className="h-4 w-4 text-brand-600" />
              Filters
            </h2>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-brand-600 hover:text-brand-700"
              >
                Reset
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-700">Category</p>
            <div className="space-y-2">
              {OPPORTUNITY_CATEGORIES.map((category) => (
                <label
                  key={category}
                  className="flex items-center gap-2.5 text-sm text-slate-600 cursor-pointer hover:text-slate-900"
                >
                  <input
                    type="checkbox"
                    checked={selectedCategories.includes(category)}
                    onChange={() =>
                      toggleItem(selectedCategories, setSelectedCategories, category)
                    }
                    className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span className="truncate">{category}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-surface-border">
            <p className="text-xs font-semibold text-slate-700">Mode</p>
            <div className="space-y-2">
              {OPPORTUNITY_MODES.map((mode) => (
                <label
                  key={mode}
                  className="flex items-center gap-2.5 text-sm text-slate-600 cursor-pointer hover:text-slate-900"
                >
                  <input
                    type="checkbox"
                    checked={selectedModes.includes(mode)}
                    onChange={() => toggleItem(selectedModes, setSelectedModes, mode)}
                    className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{mode}</span>
                </label>
              ))}
            </div>
          </div>
        </aside>

        {/* Search Bar & Results Area */}
        <div className="lg:col-span-9 space-y-5">
          <form
            onSubmit={handleSearchSubmit}
            className="cc-card p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Search by title or organisation..."
                className="w-full h-10 pl-10 pr-3 rounded-xl text-sm bg-transparent focus:outline-none text-slate-900 placeholder:text-slate-400"
              />
            </div>
            <div className="hidden sm:block h-6 w-px bg-surface-border" />
            <div className="relative sm:w-48">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={locationInput}
                onChange={(e) => setLocationInput(e.target.value)}
                placeholder="Location"
                className="w-full h-10 pl-10 pr-3 rounded-xl text-sm bg-transparent focus:outline-none text-slate-900 placeholder:text-slate-400"
              />
            </div>
            <Button type="submit" size="md">
              Search
            </Button>
          </form>

          {/* Sort & result count bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-medium text-slate-500">
              {loading
                ? 'Searching active opportunities...'
                : `Showing ${opportunities.length} of ${pagination.total} active opportunities`}
            </p>
            <div className="flex items-center gap-2">
              <label htmlFor="sortOpportunities" className="text-xs font-medium text-slate-500">
                Sort by:
              </label>
              <select
                id="sortOpportunities"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-surface-border bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/15"
              >
                <option value="newest">Newest Added</option>
                <option value="deadline">Upcoming Deadline</option>
              </select>
            </div>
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
            <div className="cc-card py-16 flex flex-col items-center justify-center gap-3">
              <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
              <p className="text-sm text-slate-500">Loading opportunities...</p>
            </div>
          ) : error ? (
            <div
              role="alert"
              className="cc-card p-8 flex flex-col items-center justify-center text-center gap-3 border-rose-200"
            >
              <AlertCircle className="h-6 w-6 text-rose-600" />
              <p className="text-sm font-semibold text-slate-900">Could not load opportunities</p>
              <p className="text-xs text-slate-500 max-w-sm">{error}</p>
              <Button variant="secondary" size="sm" onClick={fetchOpportunities}>
                Try Again
              </Button>
            </div>
          ) : opportunities.length === 0 ? (
            <EmptyState
              icon={Compass}
              title={
                hasActiveFilters
                  ? 'No matching active opportunities found'
                  : 'No active opportunities available yet'
              }
              description={
                hasActiveFilters
                  ? 'Try clearing your search term or selecting broader category and mode filters.'
                  : 'Administrators have not published any active opportunities yet. Check back soon!'
              }
              actionLabel={hasActiveFilters ? 'Reset Filters' : undefined}
              onAction={hasActiveFilters ? resetFilters : undefined}
            />
          ) : (
            <div className="space-y-4">
              {opportunities.map((opportunity) => (
                <OpportunityCard
                  key={opportunity._id}
                  opportunity={opportunity}
                  onToggleBookmark={handleToggleBookmark}
                  bookmarkLoading={bookmarkPendingId === opportunity._id}
                />
              ))}

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="pt-3 flex items-center justify-between gap-4">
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
      </div>
    </div>
  );
}
