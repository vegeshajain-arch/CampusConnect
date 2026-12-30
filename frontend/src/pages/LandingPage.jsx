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
  Wrench,
} from 'lucide-react';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';

const CATEGORIES = [
  {
    name: 'Internships',
    description: 'Engineering, design, research, and management internships curated by faculty and admins.',
    icon: Briefcase,
    accent: 'bg-indigo-50 text-indigo-800 border-indigo-100',
  },
  {
    name: 'Scholarships',
    description: 'Merit, fellowship, and academic funding scholarships verified for students.',
    icon: GraduationCap,
    accent: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  },
  {
    name: 'Workshops',
    description: 'Campus labs and hands-on workshops — integrated directly with Event registration.',
    icon: Wrench,
    accent: 'bg-cyan-50 text-cyan-700 border-cyan-100',
  },
  {
    name: 'Hackathons',
    description: 'National and campus hackathons synced through Brabble and verified organisers.',
    icon: Sparkles,
    accent: 'bg-violet-50 text-violet-700 border-violet-100',
  },
  {
    name: 'Coding Competitions',
    description: 'Algorithmic contests and competitive programming challenges in one place.',
    icon: Code2,
    accent: 'bg-sky-50 text-sky-700 border-sky-100',
  },
  {
    name: 'Case Competitions',
    description: 'Strategy, product, and business case challenges open to college teams.',
    icon: Trophy,
    accent: 'bg-amber-50 text-amber-700 border-amber-100',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'One university hub',
    description:
      'Replace scattered WhatsApp forwards and bookmarked tabs with one clean, structured student portal.',
    icon: Compass,
  },
  {
    step: '02',
    title: 'Filter by interest & deadline',
    description:
      'Browse across 7 opportunity categories plus campus workshops, then save promising listings for later.',
    icon: Bookmark,
  },
  {
    step: '03',
    title: 'Register or apply at source',
    description:
      'Campus events and workshops offer instant in-app registration. External roles open the organiser website directly.',
    icon: ExternalLink,
  },
];

const ADMIN_HIGHLIGHTS = [
  {
    title: 'Unified Opportunity Curation',
    description: 'Manage internships, scholarships, workshops, and other opportunities alongside synced competitions.',
    icon: Layers,
  },
  {
    title: 'Events & Visual Banners',
    description: 'Publish college events with uploaded banner images, seat caps, and live registration lists.',
    icon: CalendarDays,
  },
  {
    title: 'Campus Bulletin Notices',
    description: 'Broadcast prioritised announcements directly into every student dashboard with expiry windows.',
    icon: Megaphone,
  },
  {
    title: 'Resilient Provider Sync',
    description: 'Monitor Brabble API sync history, quotas, and logs while protecting admin-edited listings.',
    icon: RefreshCw,
  },
];

export default function LandingPage() {
  return (
    <div className="bg-white">
      {/* Deep Navy Editorial University Hero */}
      <section className="relative overflow-hidden bg-indigo-900 text-white border-b border-indigo-800">
        <div className="absolute inset-0 campus-grid-bg opacity-60 pointer-events-none" />
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-sky-500/15 blur-3xl pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-28">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-indigo-800 border border-sky-500/30 px-3.5 py-1.5 text-xs font-semibold text-sky-300">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                College Opportunities &amp; Campus Portal
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight leading-[1.06]">
                One Campus.{' '}
                <span className="text-sky-300">Every Opportunity.</span>
              </h1>

              <p className="text-base sm:text-lg text-indigo-100 leading-relaxed max-w-2xl">
                CampusConnect unites internships, scholarships, campus workshops, hackathons,
                coding competitions, case challenges, and college events inside a modern university
                portal built for college students.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link to="/register">
                  <Button size="lg" variant="primary" iconRight={ArrowRight}>
                    Create Student Account
                  </Button>
                </Link>
                <Link to="/login">
                  <Button
                    size="lg"
                    variant="ghost"
                    className="border border-indigo-600 text-white hover:bg-indigo-800 hover:text-white"
                  >
                    Sign In to Portal
                  </Button>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs font-medium text-indigo-100">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-sky-400" />
                  7 opportunity categories
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-sky-400" />
                  Campus workshops in Opportunity Hub
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-sky-400" />
                  Direct organiser links
                </span>
              </div>
            </div>

            {/* Bento Portal Snapshot */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
              <div className="col-span-2 rounded-2xl bg-indigo-800/80 border border-indigo-700 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                    Unified Discovery
                  </span>
                  <Badge variant="teal">Live Portal</Badge>
                </div>
                <p className="font-display text-lg font-bold text-white">
                  External Opportunities + Campus Workshops
                </p>
                <p className="text-xs text-indigo-200 leading-relaxed">
                  Admin-curated internships &amp; scholarships, Brabble-synced competitions, and
                  college-hosted workshops all searchable from a single feed.
                </p>
              </div>

              <div className="rounded-2xl bg-violet-600/20 border border-sky-500/30 p-4 space-y-1.5">
                <CalendarDays className="h-5 w-5 text-sky-300" />
                <p className="font-display text-base font-bold text-white">Campus Events</p>
                <p className="text-[11px] text-indigo-100 leading-relaxed">
                  One-click RSVPs with seat limits and visual banners.
                </p>
              </div>

              <div className="rounded-2xl bg-indigo-800/80 border border-indigo-700 p-4 space-y-1.5">
                <Megaphone className="h-5 w-5 text-amber-400" />
                <p className="font-display text-base font-bold text-white">Bulletin Board</p>
                <p className="text-[11px] text-indigo-100 leading-relaxed">
                  Urgent &amp; important notices directly on your dashboard.
                </p>
              </div>

              <div className="col-span-2 rounded-2xl bg-white/5 border border-indigo-700/80 px-5 py-3.5 flex items-center justify-between gap-3">
                <div className="text-xs text-indigo-100">
                  <span className="font-semibold text-white">Track by Year of Study</span> ·
                  1st–4th Year &amp; Graduation Cohort
                </div>
                <GraduationCap className="h-5 w-5 text-sky-300 shrink-0" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-surface-canvas border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <Badge variant="navy">How It Works</Badge>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-charcoal">
              Built like a modern university portal
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Structured, fast, and clutter-free — designed around how college students actually
              discover opportunities and campus events.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="cc-card p-6 border-t-[3px] border-t-indigo-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="h-11 w-11 rounded-xl bg-violet-50 text-violet-700 border border-violet-100 flex items-center justify-center">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-display text-sm font-extrabold tracking-widest text-indigo-100 tabular-nums">
                      {item.step}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-charcoal">{item.title}</h3>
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

      {/* Categories Grid */}
      <section id="categories" className="py-20 bg-white border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <Badge variant="brand">Opportunity Directory</Badge>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-charcoal">
                Every pathway beyond the classroom
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Six core opportunity categories plus Other Opportunities — and automatic inclusion
                of campus workshops.
              </p>
            </div>
            <Link to="/register">
              <Button variant="navy" iconRight={ArrowRight}>
                Join CampusConnect
              </Button>
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <div key={cat.name} className="cc-card-interactive p-6 flex flex-col gap-3">
                  <div
                    className={`h-11 w-11 rounded-xl border flex items-center justify-center ${cat.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-base font-bold text-charcoal">{cat.name}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{cat.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* For Campus Admins */}
      <section id="for-admins" className="py-20 bg-surface-canvas border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-5">
              <Badge variant="navy">Administration</Badge>
              <h2 className="font-display text-3xl font-bold tracking-tight text-charcoal">
                A dedicated command console for campus teams
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                Faculty and authorised admins manage opportunities, events with uploaded banners,
                announcements, student directories by year of study, and Brabble provider sync from
                one secure console.
              </p>
              <div className="pt-1">
                <Link to="/login">
                  <Button variant="navy" icon={ShieldCheck} iconRight={ArrowRight}>
                    Admin Sign In
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
              {ADMIN_HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="cc-card p-5 space-y-3">
                    <div className="h-10 w-10 rounded-xl bg-indigo-900 text-sky-300 flex items-center justify-center">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h3 className="font-display text-sm font-bold text-charcoal">{item.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-16 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-indigo-900 border border-indigo-800 px-6 py-12 sm:px-12 sm:py-14 text-center text-white relative overflow-hidden">
            <div className="absolute inset-0 campus-grid-bg opacity-40 pointer-events-none" />
            <div className="relative space-y-4">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Stay ahead of every campus deadline
              </h2>
              <p className="text-sm sm:text-base text-indigo-100 max-w-xl mx-auto">
                Create your student profile with your year of study, interests, and graduation
                cohort to start discovering verified opportunities.
              </p>
              <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
                <Link to="/register">
                  <Button variant="primary" size="lg" iconRight={ArrowRight}>
                    Create Student Account
                  </Button>
                </Link>
                <Link to="/login">
                  <Button
                    variant="ghost"
                    size="lg"
                    className="border border-indigo-600 text-white hover:bg-indigo-800 hover:text-white"
                  >
                    Sign In
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
