import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Loader2, AlertCircle, Search } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import Tabs from '../../components/common/Tabs';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import EventCard from '../../components/events/EventCard';
import eventService from '../../services/eventService';
import { getErrorMessage } from '../../services/api';
import { EVENT_CATEGORIES } from '../../utils/constants';

export default function EventsPage() {
  const [activeTab, setActiveTab] = useState('Upcoming');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await eventService.list({
        status: activeTab,
        category: categoryFilter,
        search: appliedSearch,
      });
      setEvents(response.events || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load campus events right now.'));
    } finally {
      setLoading(false);
    }
  }, [activeTab, categoryFilter, appliedSearch]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleSearch = (e) => {
    e.preventDefault();
    setAppliedSearch(searchInput.trim());
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campus Events"
        subtitle="Explore upcoming workshops, seminars, hackathons, and cultural events hosted on campus."
        badge={
          <Badge variant="brand" dot>
            {loading ? 'Loading...' : `${events.length} ${activeTab}`}
          </Badge>
        }
      />

      <Tabs
        tabs={[
          { id: 'Upcoming', label: 'Upcoming Events' },
          { id: 'Ongoing', label: 'Ongoing' },
          { id: 'Completed', label: 'Past Events' },
          { id: 'Cancelled', label: 'Cancelled' },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      {/* Search & Category filter */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <form onSubmit={handleSearch} className="cc-card p-1.5 flex items-center gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search event, venue, or organizer..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-transparent focus:outline-none text-slate-900 placeholder:text-slate-400"
            />
          </div>
          <Button type="submit" size="sm">
            Search
          </Button>
        </form>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter events by category"
          className="h-10 rounded-xl border border-surface-border bg-white px-3 text-xs font-semibold text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/15"
        >
          <option value="">All Categories</option>
          {EVENT_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 flex items-center justify-between gap-3 text-xs text-rose-800"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            {error}
          </span>
          <Button variant="ghost" size="sm" onClick={fetchEvents}>
            Retry
          </Button>
        </div>
      )}

      {loading ? (
        <div className="cc-card py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          <p className="text-sm text-slate-500">Loading campus events...</p>
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={`No ${activeTab.toLowerCase()} events found`}
          description={
            categoryFilter || appliedSearch
              ? 'Try clearing your search or selecting a different event category.'
              : activeTab === 'Upcoming'
              ? 'Campus administrators have not published any upcoming events yet.'
              : `No ${activeTab.toLowerCase()} events are currently recorded.`
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {events.map((event) => (
            <EventCard key={event._id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
