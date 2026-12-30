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
  Loader2,
  AlertCircle,
  GraduationCap,
  TicketCheck,
} from 'lucide-react';
import StatCard from '../../components/dashboard/StatCard';
import { Card, CardHeader } from '../../components/common/Card';
import Tabs from '../../components/common/Tabs';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import OpportunityCard from '../../components/opportunities/OpportunityCard';
import EventCard from '../../components/events/EventCard';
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
      campusWorkshopsCount: 0,
      totalDiscoverable: 0,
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
          campusWorkshopsCount: 0,
          totalDiscoverable: 0,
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

  const academicSummary = [
    user?.course,
    user?.branch,
    user?.currentYearOfStudy,
    user?.graduationYear ? `Class of ${user.graduationYear}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="space-y-6">
      {/* University Masthead Welcome Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-indigo-900 text-white p-6 sm:p-8 border border-indigo-800">
        <div className="absolute inset-0 campus-grid-bg opacity-50 pointer-events-none" />
        <div className="absolute -right-16 -bottom-16 h-64 w-64 rounded-full bg-sky-500/15 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-800 border border-sky-500/30 px-3 py-1 text-[11px] font-semibold text-sky-300">
              <GraduationCap className="h-3.5 w-3.5" />
              {academicSummary || 'Student Portal'}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              {firstName ? `Welcome back, ${firstName}` : 'Welcome to CampusConnect'}
            </h1>
            <p className="text-sm text-indigo-100 max-w-xl">
              Discover verified internships, scholarships, hackathons, competitions, and upcoming
              campus workshops from one unified hub.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link to="/student/opportunities">
              <Button variant="primary" icon={Compass}>
                Opportunity Hub
              </Button>
            </Link>
            <Link to="/student/events">
              <Button
                variant="ghost"
                className="border border-indigo-600 text-white hover:bg-indigo-800 hover:text-white"
                icon={CalendarDays}
              >
                Events
              </Button>
            </Link>
          </div>
        </div>
      </section>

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

      {/* 4-Column Metric Strip */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Open Opportunities"
          value={
            loading
              ? '—'
              : dashboard.stats.totalDiscoverable ?? dashboard.stats.activeOpportunities
          }
          hint={
            dashboard.stats.campusWorkshopsCount > 0
              ? `Includes ${dashboard.stats.campusWorkshopsCount} campus workshop${
                  dashboard.stats.campusWorkshopsCount === 1 ? '' : 's'
                }`
              : 'Ready to explore'
          }
          icon={Briefcase}
          tone="brand"
        />
        <StatCard
          label="Upcoming Events"
          value={loading ? '—' : dashboard.stats.upcomingEvents}
          hint="On-campus activities"
          icon={CalendarDays}
          tone="navy"
        />
        <StatCard
          label="Bookmarked"
          value={loading ? '—' : dashboard.stats.bookmarkedCount}
          hint="Saved opportunities"
          icon={Bookmark}
          tone="amber"
        />
        <StatCard
          label="Registered Events"
          value={loading ? '—' : dashboard.stats.registeredEvents}
          hint="Active campus RSVPs"
          icon={TicketCheck}
          tone="emerald"
        />
      </div>

      {/* Main Content + Campus Bulletin Rail */}
      <div className="grid xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-6 min-w-0">
          <Tabs
            tabs={[
              { id: 'overview', label: 'Recent Opportunities' },
              {
                id: 'deadlines',
                label: 'Upcoming Deadlines',
                count: dashboard.upcomingDeadlines.length,
              },
              { id: 'categories', label: 'Explore Categories', count: OPPORTUNITY_CATEGORIES.length },
            ]}
            activeTab={activeTab}
            onChange={setActiveTab}
          />

          {loading ? (
            <div className="cc-card py-16 flex flex-col items-center justify-center gap-3">
              <Loader2 className="h-6 w-6 animate-spin text-violet-600" />
              <p className="text-sm text-slate-500">Loading your portal...</p>
            </div>
          ) : activeTab === 'overview' ? (
            <div className="space-y-6">
              {dashboard.recentOpportunities.length === 0 ? (
                <EmptyState
                  icon={Briefcase}
                  title="No active opportunities yet"
                  description="Check the Opportunity Hub for campus workshops or wait for newly published listings."
                  actionLabel="Open Opportunity Hub"
                  onAction={() => navigate('/student/opportunities')}
                />
              ) : (
                <div className="grid md:grid-cols-2 gap-4">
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

              {dashboard.upcomingEvents.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold text-charcoal">
                      Upcoming Campus Events
                    </h2>
                    <Link to="/student/events">
                      <Button variant="ghost" size="sm" iconRight={ArrowRight}>
                        See all
                      </Button>
                    </Link>
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {dashboard.upcomingEvents.map((event) => (
                      <EventCard key={event._id} event={event} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : activeTab === 'deadlines' ? (
            dashboard.upcomingDeadlines.length === 0 ? (
              <EmptyState
                icon={Clock}
                title="No upcoming deadlines"
                description="Active opportunities with upcoming deadlines will appear here sorted soonest first."
              />
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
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
              {dashboard.categories.map(({ category, count, campusEventCount = 0 }) => {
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
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-charcoal truncate">{category}</p>
                        {campusEventCount > 0 && (
                          <p className="text-[11px] text-violet-700 font-medium">
                            Includes {campusEventCount} campus workshop
                            {campusEventCount === 1 ? '' : 's'}
                          </p>
                        )}
                      </div>
                    </div>
                    <Badge variant={count > 0 ? 'brand' : 'neutral'}>{count} open</Badge>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Campus Bulletin Rail */}
        <aside className="xl:col-span-4 space-y-5">
          <Card>
            <CardHeader
              title="Campus Bulletin"
              subtitle="Latest active announcements"
              action={
                <Link
                  to="/student/announcements"
                  className="text-xs font-semibold text-violet-700 hover:text-violet-800"
                >
                  View all
                </Link>
              }
            />
            {dashboard.latestAnnouncements.length === 0 ? (
              <div className="rounded-xl border border-dashed border-surface-border bg-surface-subtle p-6 text-center space-y-2">
                <Megaphone className="mx-auto h-5 w-5 text-slate-400" />
                <p className="text-xs font-semibold text-indigo-800">No active notices</p>
                <p className="text-[11px] text-slate-500">
                  Official campus updates will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {dashboard.latestAnnouncements.map((item) => (
                  <Link
                    key={item._id}
                    to="/student/announcements"
                    className="block rounded-xl border border-surface-border bg-surface-subtle/70 p-3.5 hover:border-violet-200 hover:bg-white transition-all space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={PRIORITY_BADGE_MAP[item.priority] || 'neutral'} dot>
                        {item.priority}
                      </Badge>
                      <span className="text-[10px] text-slate-400 tabular-nums">
                        {formatDate(item.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-charcoal line-clamp-1">{item.title}</p>
                    <p className="text-[11px] text-slate-500 line-clamp-2">{item.description}</p>
                  </Link>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title="Quick Links" />
            <div className="space-y-2">
              {[
                { label: 'My Bookmarks', to: '/student/bookmarks', icon: Bookmark, meta: `${dashboard.stats.bookmarkedCount} saved` },
                { label: 'My Registrations', to: '/student/registrations', icon: TicketCheck, meta: `${dashboard.stats.registeredEvents} active` },
                { label: 'Profile Settings', to: '/student/profile', icon: GraduationCap, meta: user?.currentYearOfStudy || 'Update year' },
              ].map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="flex items-center justify-between gap-3 rounded-xl border border-surface-border px-3.5 py-2.5 text-sm font-medium text-indigo-800 hover:bg-surface-subtle hover:border-violet-200 transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-violet-600" />
                      {link.label}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">{link.meta}</span>
                  </Link>
                );
              })}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
