import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  CalendarDays,
  Bookmark,
  Megaphone,
  Compass,
  Clock,
  ArrowRight,
  UserCircle2,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import StatCard from '../../components/dashboard/StatCard';
import { Card, CardHeader } from '../../components/common/Card';
import Tabs from '../../components/common/Tabs';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import OpportunityCard from '../../components/opportunities/OpportunityCard';
import opportunityService from '../../services/opportunityService';
import bookmarkService from '../../services/bookmarkService';
import { getErrorMessage } from '../../services/api';
import {
  OPPORTUNITY_CATEGORIES,
  CATEGORY_COLOR_MAP,
  PRIORITY_BADGE_MAP,
} from '../../utils/constants';
import { formatDate } from '../../utils/dateUtils';
import { cn } from '../../utils/cn';
import { useAuth } from '../../context/AuthContext';

export default function StudentDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookmarkPendingId, setBookmarkPendingId] = useState(null);
  const [dashboard, setDashboard] = useState({
    stats: {
      activeOpportunities: 0,
      bookmarkedCount: 0,
      upcomingEvents: 0,
      registeredEvents: 0,
    },
    recentOpportunities: [],
    upcomingDeadlines: [],
    upcomingEvents: [],
    latestAnnouncements: [],
    categories: OPPORTUNITY_CATEGORIES.map((category) => ({ category, count: 0 })),
  });

  const navigate = useNavigate();
  const { user } = useAuth();
  const firstName = user?.name?.trim()?.split(/\s+/)[0] || '';

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await opportunityService.getStudentDashboard();
      setDashboard({
        stats: data.stats || {
          activeOpportunities: 0,
          bookmarkedCount: 0,
          upcomingEvents: 0,
          registeredEvents: 0,
        },
        recentOpportunities: data.recentOpportunities || [],
        upcomingDeadlines: data.upcomingDeadlines || [],
        upcomingEvents: data.upcomingEvents || [],
        latestAnnouncements: data.latestAnnouncements || [],
        categories:
          data.categories || OPPORTUNITY_CATEGORIES.map((category) => ({ category, count: 0 })),
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load dashboard summary right now.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleToggleBookmark = async (opportunity) => {
    setBookmarkPendingId(opportunity._id);
    try {
      const willRemove = opportunity.isBookmarked;
      if (willRemove) {
        await bookmarkService.remove(opportunity._id);
      } else {
        await bookmarkService.add(opportunity._id);
      }

      const updateList = (list) =>
        list.map((item) =>
          item._id === opportunity._id ? { ...item, isBookmarked: !willRemove } : item
        );

      setDashboard((prev) => ({
        ...prev,
        stats: {
          ...prev.stats,
          bookmarkedCount: Math.max(0, prev.stats.bookmarkedCount + (willRemove ? -1 : 1)),
        },
        recentOpportunities: updateList(prev.recentOpportunities),
        upcomingDeadlines: updateList(prev.upcomingDeadlines),
      }));
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to update bookmark.'));
    } finally {
      setBookmarkPendingId(null);
    }
  };

  return (
    <div className="grid xl:grid-cols-12 gap-6 items-start">
      {/* Main Column */}
      <div className="xl:col-span-8 space-y-6 min-w-0">
        {/* Welcome Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900">
              {firstName ? `Welcome, ${firstName}` : 'Welcome to CampusConnect'}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Your personalised hub for internships, hackathons, scholarships, and campus events.
            </p>
          </div>
          <Link to="/student/opportunities">
            <Button icon={Compass}>Browse Opportunities</Button>
          </Link>
        </div>

        {/* Underline Tabs */}
        <Tabs
          tabs={[
            { id: 'overview', label: 'Overview' },
            {
              id: 'deadlines',
              label: 'Upcoming Deadlines',
              count: dashboard.upcomingDeadlines.length,
            },
            { id: 'categories', label: 'By Category', count: OPPORTUNITY_CATEGORIES.length },
          ]}
          activeTab={activeTab}
          onChange={setActiveTab}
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
            <Button variant="ghost" size="sm" onClick={loadDashboard}>
              Retry
            </Button>
          </div>
        )}

        {/* KPI Stat Row */}
        <div className="grid sm:grid-cols-3 gap-4">
          <StatCard
            label="Active Opportunities"
            value={loading ? '—' : dashboard.stats.activeOpportunities}
            hint="Open for applications"
            icon={Briefcase}
            tone="brand"
          />
          <StatCard
            label="Upcoming Events"
            value={loading ? '—' : dashboard.stats.upcomingEvents}
            hint={`${loading ? '—' : dashboard.stats.registeredEvents} registered`}
            icon={CalendarDays}
            tone="violet"
          />
          <StatCard
            label="Bookmarked"
            value={loading ? '—' : dashboard.stats.bookmarkedCount}
            hint="Saved for later"
            icon={Bookmark}
            tone="sky"
          />
        </div>

        {/* Tab Content */}
        {loading ? (
          <div className="cc-card py-16 flex flex-col items-center justify-center gap-3">
            <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
            <p className="text-sm text-slate-500">Loading your dashboard...</p>
          </div>
        ) : activeTab === 'overview' ? (
          <div className="space-y-6">
            <Card>
              <CardHeader
                title="Recently Added Opportunities"
                subtitle="Latest active opportunities stored in MongoDB."
                action={
                  <Link to="/student/opportunities">
                    <Button variant="ghost" size="sm" iconRight={ArrowRight}>
                      View all
                    </Button>
                  </Link>
                }
              />
              {dashboard.recentOpportunities.length === 0 ? (
                <EmptyState
                  className="border-dashed shadow-none bg-surface-subtle/60 py-10"
                  icon={Briefcase}
                  title="No active opportunities yet"
                  description="Once administrators add active opportunities, the newest listings will appear here automatically."
                  actionLabel="Open Opportunity Hub"
                  onAction={() => navigate('/student/opportunities')}
                />
              ) : (
                <div className="space-y-4">
                  {dashboard.recentOpportunities.map((opportunity) => (
                    <OpportunityCard
                      key={opportunity._id}
                      opportunity={opportunity}
                      onToggleBookmark={handleToggleBookmark}
                      bookmarkLoading={bookmarkPendingId === opportunity._id}
                      compact
                    />
                  ))}
                </div>
              )}
            </Card>

            {/* Quick Navigation Actions */}
            <div className="grid sm:grid-cols-2 gap-4">
              <Link to="/student/bookmarks" className="cc-card-interactive p-5 flex items-center gap-4">
                <div className="h-11 w-11 rounded-xl bg-brand-50 text-brand-600 border border-brand-100 flex items-center justify-center shrink-0">
                  <Bookmark className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900">My Bookmarks</h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {dashboard.stats.bookmarkedCount} saved opportunities
                  </p>
                </div>
              </Link>

              <Link
                to="/student/registrations"
                className="cc-card-interactive p-5 flex items-center gap-4"
              >
                <div className="h-11 w-11 rounded-xl bg-violet-50 text-violet-600 border border-violet-100 flex items-center justify-center shrink-0">
                  <CalendarDays className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900">My Registrations</h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {dashboard.stats.registeredEvents} registered event
                    {dashboard.stats.registeredEvents === 1 ? '' : 's'}
                  </p>
                </div>
              </Link>
            </div>

            {dashboard.upcomingEvents.length > 0 && (
              <Card>
                <CardHeader
                  title="Upcoming Campus Events"
                  subtitle="Next events open on campus."
                  action={
                    <Link to="/student/events">
                      <Button variant="ghost" size="sm" iconRight={ArrowRight}>
                        View all
                      </Button>
                    </Link>
                  }
                />
                <div className="divide-y divide-surface-border">
                  {dashboard.upcomingEvents.map((event) => (
                    <Link
                      key={event._id}
                      to={`/student/events/${event._id}`}
                      className="py-3 flex items-center justify-between gap-4 hover:bg-surface-subtle/60 px-2 rounded-lg transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {event.title}
                        </p>
                        <p className="text-xs text-slate-500 truncate mt-0.5 tabular-nums">
                          {formatDate(event.eventDate)} · {event.venue}
                        </p>
                      </div>
                      <Badge variant="brand">{event.category}</Badge>
                    </Link>
                  ))}
                </div>
              </Card>
            )}
          </div>
        ) : activeTab === 'deadlines' ? (
          dashboard.upcomingDeadlines.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No upcoming deadlines"
              description="Active opportunities with upcoming deadlines will appear here sorted from soonest to latest."
            />
          ) : (
            <div className="space-y-4">
              {dashboard.upcomingDeadlines.map((opportunity) => (
                <OpportunityCard
                  key={opportunity._id}
                  opportunity={opportunity}
                  onToggleBookmark={handleToggleBookmark}
                  bookmarkLoading={bookmarkPendingId === opportunity._id}
                  compact
                />
              ))}
            </div>
          )
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {dashboard.categories.map(({ category, count }) => {
              const style =
                CATEGORY_COLOR_MAP[category] || CATEGORY_COLOR_MAP['Other Opportunities'];
              return (
                <Link
                  key={category}
                  to={`/student/opportunities?category=${encodeURIComponent(category)}`}
                  className="cc-card-interactive p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={cn('h-2.5 w-2.5 rounded-full shrink-0', style.dot)} />
                    <span className="text-sm font-semibold text-slate-900 truncate">
                      {category}
                    </span>
                  </div>
                  <Badge variant={count > 0 ? 'brand' : 'neutral'}>{count} active</Badge>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Rail */}
      <aside className="xl:col-span-4 space-y-6">
        <Card className="text-center">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900">My Profile</h2>
            <Link
              to="/student/profile"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              Edit
            </Link>
          </div>

          <div className="mx-auto h-16 w-16 rounded-2xl bg-brand-50 text-brand-600 border border-brand-100 flex items-center justify-center">
            <UserCircle2 className="h-8 w-8" />
          </div>
          <h3 className="mt-3 text-base font-bold text-slate-900">
            {user?.name || 'Student Account'}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 truncate">{user?.email}</p>
          {(user?.course || user?.branch || user?.graduationYear) && (
            <p className="text-xs text-slate-600 mt-1.5 font-medium">
              {[user?.course, user?.branch, user?.graduationYear].filter(Boolean).join(' · ')}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3 mt-5 pt-5 border-t border-surface-border">
            <div className="rounded-xl bg-surface-canvas p-3">
              <p className="text-xl font-bold text-brand-700 tabular-nums">
                {String(dashboard.stats.bookmarkedCount).padStart(2, '0')}
              </p>
              <p className="text-[11px] font-medium text-slate-500 mt-0.5">Saved Items</p>
            </div>
            <div className="rounded-xl bg-surface-canvas p-3">
              <p className="text-xl font-bold text-brand-700 tabular-nums">
                {String(dashboard.stats.registeredEvents).padStart(2, '0')}
              </p>
              <p className="text-[11px] font-medium text-slate-500 mt-0.5">Events Joined</p>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Latest Announcements"
            action={
              <Link
                to="/student/announcements"
                className="text-xs font-semibold text-brand-600 hover:text-brand-700"
              >
                See all
              </Link>
            }
          />
          {dashboard.latestAnnouncements.length === 0 ? (
            <div className="rounded-xl border border-dashed border-surface-border bg-surface-subtle p-5 text-center space-y-2">
              <div className="mx-auto h-9 w-9 rounded-xl bg-white border border-surface-border flex items-center justify-center text-slate-400">
                <Megaphone className="h-4 w-4" />
              </div>
              <p className="text-xs font-semibold text-slate-700">No active announcements</p>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Campus notices published by administrators will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {dashboard.latestAnnouncements.map((item) => (
                <Link
                  key={item._id}
                  to="/student/announcements"
                  className="block rounded-xl border border-surface-border bg-surface-subtle/60 p-3.5 hover:bg-slate-50 transition-colors space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={PRIORITY_BADGE_MAP[item.priority] || 'neutral'} dot>
                      {item.priority}
                    </Badge>
                    <span className="text-[10px] text-slate-400 tabular-nums">
                      {formatDate(item.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-900 line-clamp-1">{item.title}</p>
                  <p className="text-[11px] text-slate-500 line-clamp-2">{item.description}</p>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </aside>
    </div>
  );
}
