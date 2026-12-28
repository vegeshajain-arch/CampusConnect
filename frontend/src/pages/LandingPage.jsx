import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Code2,
  Compass,
  ExternalLink,
  GraduationCap,
  Layers,
  Megaphone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  Wrench,
} from 'lucide-react';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';

const CATEGORIES = [
  {
    name: 'Internships',
    description: 'Curated engineering, design, research, and business internships across industries.',
    icon: Briefcase,
    tone: 'bg-brand-50 text-brand-700 border-brand-100',
  },
  {
    name: 'Hackathons',
    description: 'Student and open hackathons synced from supported providers and campus organisers.',
    icon: Sparkles,
    tone: 'bg-violet-50 text-violet-700 border-violet-100',
  },
  {
    name: 'Coding Competitions',
    description: 'Algorithmic contests and national coding challenges in one searchable feed.',
    icon: Code2,
    tone: 'bg-sky-50 text-sky-700 border-sky-100',
  },
  {
    name: 'Case Competitions',
    description: 'Strategy, finance, and product case competitions from universities and companies.',
    icon: Trophy,
    tone: 'bg-amber-50 text-amber-700 border-amber-100',
  },
  {
    name: 'Scholarships',
    description: 'Merit, need-based, and fellowship scholarships verified by campus administrators.',
    icon: GraduationCap,
    tone: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  },
  {
    name: 'Workshops',
    description: 'Hands-on bootcamps, speaker sessions, and technical workshops on campus and online.',
    icon: Wrench,
    tone: 'bg-rose-50 text-rose-700 border-rose-100',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Discover in one place',
    description:
      'Replace scattered WhatsApp forwards and bookmarked tabs with a single, structured opportunity feed.',
    icon: Compass,
  },
  {
    step: '02',
    title: 'Filter & save what fits',
    description:
      'Narrow by category, mode, and deadline. Bookmark promising opportunities to revisit before deadlines close.',
    icon: Bookmark,
  },
  {
    step: '03',
    title: 'Apply at the source',
    description:
      'External opportunities link straight to the original organiser website. Campus events support in-app registration.',
    icon: ExternalLink,
  },
];

const ADMIN_HIGHLIGHTS = [
  {
    title: 'Centralised Opportunity Management',
    description: 'Add, edit, verify, and retire internships, scholarships, workshops, and campus listings.',
    icon: Layers,
  },
  {
    title: 'Campus Events & Registrations',
    description: 'Publish college events, cap participant seats, and review duplicate-free student registrations.',
    icon: CalendarDays,
  },
  {
    title: 'Announcements & Updates',
    description: 'Broadcast prioritised notices with publish and expiry windows directly to student dashboards.',
    icon: Megaphone,
  },
  {
    title: 'External Sync Visibility',
    description: 'Monitor modular provider sync logs without letting external API outages disrupt your database.',
    icon: RefreshCw,
  },
];

export default function LandingPage() {
  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-surface-border bg-gradient-to-b from-surface-subtle via-white to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-28">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Hero Copy */}
            <div className="lg:col-span-6 space-y-7">
              <Badge variant="brand" dot>
                One Platform. Every Opportunity.
              </Badge>

              <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight text-slate-900 leading-[1.08]">
                Every campus opportunity,{' '}
                <span className="text-brand-600">organized in one hub.</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                CampusConnect brings internships, hackathons, coding competitions, scholarships,
                workshops, and college events together — so students never miss a deadline buried
                in group chats.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link to="/register">
                  <Button size="lg" iconRight={ArrowRight}>
                    Create Student Account
                  </Button>
                </Link>
                <Link to="/student/dashboard">
                  <Button variant="secondary" size="lg">
                    Explore Student Preview
                  </Button>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Direct organiser links
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  One-click event registration
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Admin-verified listings
                </span>
              </div>
            </div>

            {/* Clean Architectural UI Preview (Structural Wireframe, no fake verified listings) */}
            <div className="lg:col-span-6">
              <div className="rounded-3xl border border-surface-border bg-surface-canvas p-3 sm:p-4 shadow-elevated">
                <div className="rounded-2xl bg-white border border-surface-border overflow-hidden">
                  {/* Mock window bar */}
                  <div className="h-10 px-4 border-b border-surface-border bg-surface-subtle flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                    </div>
                    <span className="text-[11px] font-medium text-slate-400">
                      CampusConnect · Workspace Preview
                    </span>
                    <span className="text-[11px] font-semibold text-brand-600">UI Layout</span>
                  </div>

                  {/* Mock inner dashboard layout */}
                  <div className="grid grid-cols-12 min-h-[300px]">
                    {/* Mini sidebar */}
                    <div className="hidden sm:flex col-span-3 border-r border-surface-border p-3 flex-col gap-2 bg-white">
                      {[
                        { label: 'Dashboard', active: true },
                        { label: 'Opportunities', active: false },
                        { label: 'Events', active: false },
                        { label: 'Bookmarks', active: false },
                        { label: 'Announcements', active: false },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className={`rounded-lg px-2.5 py-2 text-[11px] font-semibold ${
                            item.active
                              ? 'bg-brand-50 text-brand-700 border-l-2 border-brand-600'
                              : 'text-slate-400'
                          }`}
                        >
                          {item.label}
                        </div>
                      ))}
                    </div>

                    {/* Mini main content */}
                    <div className="col-span-12 sm:col-span-9 p-4 sm:p-5 bg-surface-canvas/60 space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-bold text-slate-900">Student Dashboard</p>
                          <p className="text-[11px] text-slate-500">
                            Personalised feed · Bookmarks · Deadlines
                          </p>
                        </div>
                        <Badge variant="brand">7 Categories</Badge>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5">
                        {[
                          { label: 'Opportunities', sub: 'Central DB' },
                          { label: 'Campus Events', sub: 'Live RSVPs' },
                          { label: 'Bookmarks', sub: 'Saved items' },
                        ].map((stat) => (
                          <div
                            key={stat.label}
                            className="rounded-xl bg-white border border-surface-border p-3"
                          >
                            <p className="text-[10px] font-medium text-slate-400">{stat.label}</p>
                            <div className="mt-2 h-2 w-12 rounded-full bg-brand-100" />
                            <p className="mt-2 text-[10px] font-semibold text-slate-600">
                              {stat.sub}
                            </p>
                          </div>
                        ))}
                      </div>

                      {/* Structural feed rows */}
                      <div className="space-y-2.5">
                        {[
                          { tag: 'Internships', mode: 'External URL', tone: 'brand' },
                          { tag: 'Hackathons', mode: 'Provider Sync', tone: 'violet' },
                          { tag: 'College Event', mode: 'In-app RSVP', tone: 'success' },
                        ].map((row) => (
                          <div
                            key={row.tag}
                            className="rounded-xl bg-white border border-surface-border p-3 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="h-8 w-8 rounded-lg bg-surface-muted border border-surface-border shrink-0" />
                              <div className="space-y-1.5 min-w-0">
                                <div className="h-2.5 w-28 sm:w-36 rounded-full bg-slate-200" />
                                <div className="h-2 w-20 rounded-full bg-slate-100" />
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <Badge variant={row.tone}>{row.tag}</Badge>
                              <span className="hidden sm:inline text-[10px] text-slate-400">
                                {row.mode}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-white border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <Badge variant="neutral">How It Works</Badge>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              Built for focused discovery, not noisy feeds
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Every listing is stored in MongoDB, validated for deadlines and URLs, and served
              cleanly across web and mobile.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="cc-card p-6 flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <div className="h-11 w-11 rounded-xl bg-brand-50 text-brand-600 border border-brand-100 flex items-center justify-center">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-bold tracking-wider text-slate-300 tabular-nums">
                      STEP {item.step}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
                    <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section id="categories" className="py-20 bg-surface-canvas border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <Badge variant="violet">Opportunity Categories</Badge>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
                Everything students pursue beyond the classroom
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Plus a dedicated category for college-specific and interdisciplinary listings.
              </p>
            </div>
            <Link to="/student/opportunities">
              <Button variant="secondary" iconRight={ArrowRight}>
                Preview Opportunity Hub
              </Button>
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <div key={cat.name} className="cc-card-interactive p-6">
                  <div
                    className={`h-10 w-10 rounded-xl border flex items-center justify-center mb-4 ${cat.tone}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{cat.name}</h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{cat.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Admin Section */}
      <section id="for-admins" className="py-20 bg-white border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-5">
              <Badge variant="brand">For Campus Administrators</Badge>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                One console to manage opportunities, events, and announcements
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                Admin accounts are provisioned securely via seed scripts — never via public sign-up
                — giving faculty and placement teams clean operational control.
              </p>
              <div className="flex items-center gap-3 pt-2">
                <Link to="/admin/dashboard">
                  <Button variant="primary" icon={ShieldCheck} iconRight={ArrowRight}>
                    Open Admin Preview
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-5">
              {ADMIN_HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="cc-card p-5 space-y-3">
                    <div className="h-9 w-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 bg-surface-canvas">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-brand-700 px-6 py-12 sm:px-12 sm:py-16 text-center text-white shadow-elevated">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
              <Users className="h-6 w-6 text-white" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Ready to centralise campus opportunities?
            </h2>
            <p className="mt-3 text-sm sm:text-base text-brand-100 max-w-xl mx-auto">
              Explore the Phase 1 Student and Admin workspaces or sign up to prepare your profile
              for live opportunity discovery.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to="/register">
                <Button className="bg-white text-brand-700 hover:bg-brand-50 shadow-none" size="lg">
                  Student Registration
                </Button>
              </Link>
              <Link to="/login">
                <Button
                  className="bg-brand-600/80 text-white border border-white/25 hover:bg-brand-600 shadow-none"
                  size="lg"
                >
                  Sign In
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
