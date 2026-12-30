import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Briefcase,
  CheckCircle2,
  Clock,
  RefreshCw,
  Plus,
  Megaphone,
  ArrowRight,
  CalendarDays,
  Loader2,
  AlertCircle,
  GraduationCap,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import StatCard from '../../components/dashboard/StatCard';
import { Card, CardHeader } from '../../components/common/Card';
import { PageHeader } from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import opportunityService from '../../services/opportunityService';
import syncService from '../../services/syncService';
import { getErrorMessage } from '../../services/api';
import { OPPORTUNITY_CATEGORIES } from '../../utils/constants';
import { formatDate } from '../../utils/dateUtils';

const EMPTY_CATEGORY_DATA = OPPORTUNITY_CATEGORIES.map((category) => ({
  category,
  name: category.split(' ')[0],
  active: 0,
  expired: 0,
  total: 0,
}));

const SOURCE_HEALTH_BADGE = {
  healthy: { label: 'Live', variant: 'success' },
  ready: { label: 'Ready', variant: 'brand' },
  syncing: { label: 'Syncing', variant: 'brand' },
  degraded: { label: 'Partial', variant: 'warning' },
  error: { label: 'Failed', variant: 'danger' },
  not_configured: { label: 'Not Configured', variant: 'neutral' },
};

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dataSources, setDataSources] = useState([]);
  const [data, setData] = useState({
    stats: {
      totalStudents: 0,
      totalOpportunities: 0,
      activeOpportunities: 0,
      expiredOpportunities: 0,
      totalEvents: 0,
      upcomingEvents: 0,
      totalRegistrations: 0,
      totalAnnouncements: 0,
      activeAnnouncements: 0,
    },
    categoryDistribution: EMPTY_CATEGORY_DATA,
    recentOpportunities: [],
  });

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [response, syncStatus] = await Promise.all([
        opportunityService.getAdminStats(),
        syncService.getStatus().catch(() => ({ sources: [] })),
      ]);
      setDataSources(syncStatus.sources || []);
      setData({
        stats: response.stats || {
          totalStudents: 0,
          totalOpportunities: 0,
          activeOpportunities: 0,
          expiredOpportunities: 0,
          totalEvents: 0,
          upcomingEvents: 0,
          totalRegistrations: 0,
          totalAnnouncements: 0,
          activeAnnouncements: 0,
        },
        categoryDistribution: response.categoryDistribution || EMPTY_CATEGORY_DATA,
        recentOpportunities: response.recentOpportunities || [],
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load platform statistics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const maxBarValue = Math.max(
    5,
    ...data.categoryDistribution.map((entry) => entry.total || 0)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Dashboard"
        subtitle="Live opportunity metrics, category distribution, and management shortcuts."
        badge={
          <Badge variant="violet" dot>
            Live Data
          </Badge>
        }
        actions={
          <>
            <Link to="/admin/events/new">
              <Button variant="secondary" icon={CalendarDays}>
                New Event
              </Button>
            </Link>
            <Link to="/admin/opportunities/new">
              <Button icon={Plus}>Add Opportunity</Button>
            </Link>
          </>
        }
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
          <Button variant="ghost" size="sm" onClick={loadStats}>
            Retry
          </Button>
        </div>
      )}

      {/* Platform KPI Row */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Opportunities"
          value={loading ? '—' : data.stats.totalOpportunities}
          hint="All records in MongoDB"
          icon={Briefcase}
          tone="brand"
        />
        <StatCard
          label="Active Opportunities"
          value={loading ? '—' : data.stats.activeOpportunities}
          hint="Visible to students"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Expired Opportunities"
          value={loading ? '—' : data.stats.expiredOpportunities}
          hint="Preserved for reference"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Registered Students"
          value={loading ? '—' : data.stats.totalStudents}
          hint="Active student accounts"
          icon={Users}
          tone="violet"
        />
      </div>

      {/* Secondary Campus Engagement KPI Row */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Events"
          value={loading ? '—' : data.stats.totalEvents}
          hint="All college events"
          icon={CalendarDays}
          tone="sky"
        />
        <StatCard
          label="Upcoming Events"
          value={loading ? '—' : data.stats.upcomingEvents}
          hint="Open or scheduled"
          icon={CalendarDays}
          tone="emerald"
        />
        <StatCard
          label="Event Registrations"
          value={loading ? '—' : data.stats.totalRegistrations}
          hint="Active student RSVPs"
          icon={Users}
          tone="violet"
        />
        <StatCard
          label="Total Announcements"
          value={loading ? '—' : data.stats.totalAnnouncements}
          hint={`${loading ? '—' : data.stats.activeAnnouncements} active notices`}
          icon={Megaphone}
          tone="brand"
        />
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Category Distribution Chart */}
        <Card className="lg:col-span-7">
          <CardHeader
            title="Opportunity Category Distribution"
            subtitle="Active vs expired counts across all 7 categories."
            action={
              <div className="flex items-center gap-3 text-[11px] font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-indigo-800" />
                  Active
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-violet-400" />
                  Expired
                </span>
              </div>
            }
          />
          <div className="h-64 w-full">
            {loading ? (
              <div className="h-full flex items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.categoryDistribution}
                  margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6E9F2" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={{ stroke: '#E6E9F2' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    domain={[0, maxBarValue]}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#EEF2FF' }}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E6E9F2',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="active"
                    name="Active"
                    stackId="a"
                    fill="#3730A3"
                    radius={[0, 0, 0, 0]}
                    maxBarSize={38}
                  />
                  <Bar
                    dataKey="expired"
                    name="Expired"
                    stackId="a"
                    fill="#A78BFA"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={38}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        {/* External Data Sync Status */}
        <Card className="lg:col-span-5">
          <CardHeader
            title="External Data Source Status"
            subtitle="Modular provider architecture keeps the app resilient."
            action={
              <Link to="/admin/data-sources">
                <Button variant="ghost" size="sm" iconRight={ArrowRight}>
                  Details
                </Button>
              </Link>
            }
          />
          <div className="space-y-3">
            {loading ? (
              <div className="py-8 flex justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
              </div>
            ) : dataSources.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                Data source status unavailable.
              </p>
            ) : (
              dataSources.map((source) => {
                const badgeMeta =
                  SOURCE_HEALTH_BADGE[source.health] || SOURCE_HEALTH_BADGE.not_configured;
                return (
                  <div
                    key={source.id}
                    className="rounded-xl border border-surface-border bg-surface-subtle p-4 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{source.name}</p>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        {source.description}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-1.5 tabular-nums">
                        {source.records?.active || 0} active · {source.records?.total || 0} total
                      </p>
                    </div>
                    <Badge variant={badgeMeta.variant}>{badgeMeta.label}</Badge>
                  </div>
                );
              })
            )}
          </div>
        </Card>
      </div>

      {/* Recent Opportunities + Quick Links */}
      <div className="grid lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Recently Added Opportunities"
            subtitle="Latest records created in MongoDB."
            action={
              <Link to="/admin/opportunities">
                <Button variant="ghost" size="sm" iconRight={ArrowRight}>
                  Manage all
                </Button>
              </Link>
            }
          />
          {loading ? (
            <div className="py-10 flex justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
            </div>
          ) : data.recentOpportunities.length === 0 ? (
            <div className="rounded-xl border border-dashed border-surface-border bg-surface-subtle/60 p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-800">No opportunities yet</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Add your first internship, hackathon, scholarship, or workshop to populate the
                Student Opportunity Hub.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-surface-border">
              {data.recentOpportunities.map((opp) => (
                <Link
                  key={opp._id}
                  to={`/admin/opportunities/${opp._id}/edit`}
                  className="py-3 flex items-center justify-between gap-4 hover:bg-surface-subtle/60 px-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{opp.title}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {opp.organisation} · Due {formatDate(opp.deadline)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant="brand">{opp.category}</Badge>
                    <Badge variant={opp.isExpired ? 'danger' : 'success'} dot>
                      {opp.isExpired ? 'Expired' : 'Active'}
                    </Badge>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader title="Quick Management Actions" />
          <div className="space-y-2.5">
            {[
              { label: 'Manage Opportunities', to: '/admin/opportunities', icon: Briefcase },
              { label: 'Add Opportunity', to: '/admin/opportunities/new', icon: Plus },
              { label: 'Manage College Events', to: '/admin/events', icon: CalendarDays },
              { label: 'Student Directory', to: '/admin/students', icon: GraduationCap },
              { label: 'Publish Announcement', to: '/admin/announcements', icon: Megaphone },
              { label: 'View Sync Logs', to: '/admin/data-sources', icon: RefreshCw },
            ].map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.to}
                  to={action.to}
                  className="flex items-center justify-between gap-3 rounded-xl border border-surface-border px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 text-brand-600" />
                    {action.label}
                  </span>
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                </Link>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
