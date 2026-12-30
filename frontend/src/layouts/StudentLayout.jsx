import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Compass,
  Bookmark,
  CalendarDays,
  TicketCheck,
  Megaphone,
  UserCircle2,
  Bell,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import Logo from '../components/common/Logo';
import { useAuth } from '../context/AuthContext';
import { cn } from '../utils/cn';

const STUDENT_NAV_ITEMS = [
  { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Opportunity Hub', to: '/student/opportunities', icon: Compass },
  { label: 'Campus Events', to: '/student/events', icon: CalendarDays },
  { label: 'My Bookmarks', to: '/student/bookmarks', icon: Bookmark },
  { label: 'Registrations', to: '/student/registrations', icon: TicketCheck },
  { label: 'Announcements', to: '/student/announcements', icon: Megaphone },
  { label: 'Profile', to: '/student/profile', icon: UserCircle2 },
];

const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

/**
 * Two-tier University Student Portal Layout:
 * - Tier 1: Deep Indigo identity masthead with CampusConnect branding & user menu
 * - Tier 2: Crisp horizontal tab navigation bar with Teal active underline indicators
 */
export default function StudentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface-canvas">
      {/* Tier 1: Deep Navy Masthead */}
      <header className="sticky top-0 z-30 bg-indigo-900 text-white border-b border-indigo-800">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg p-2 text-indigo-100 hover:bg-indigo-800 hover:text-white"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Logo to="/student/dashboard" size="md" theme="dark" />
            <span className="hidden sm:inline-flex items-center rounded-md bg-indigo-800 border border-indigo-700 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-300">
              Campus Portal
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              to="/student/announcements"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-800/80 border border-indigo-700 text-indigo-100 hover:text-white hover:border-sky-500/50 transition-colors"
              aria-label="Announcements"
              title="Campus Announcements"
            >
              <Bell className="h-4 w-4" />
            </Link>

            <Link
              to="/student/profile"
              className="flex items-center gap-2.5 rounded-xl pl-1.5 pr-3 py-1 bg-indigo-800/60 border border-indigo-700/80 hover:border-sky-500/50 transition-colors"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-600 text-[11px] font-bold text-white">
                {getInitials(user?.name)}
              </div>
              <div className="hidden md:block text-left leading-tight">
                <p className="text-xs font-semibold text-white truncate max-w-[140px]">
                  {user?.name || 'Student'}
                </p>
                <p className="text-[10px] text-indigo-200 truncate max-w-[140px]">
                  {[user?.currentYearOfStudy, user?.branch].filter(Boolean).join(' · ') ||
                    'Student Account'}
                </p>
              </div>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-indigo-700 text-xs font-semibold text-indigo-100 hover:bg-rose-600/20 hover:text-rose-200 hover:border-rose-500/40 transition-colors"
              title="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Sign out</span>
            </button>
          </div>
        </div>

        {/* Tier 2: Horizontal Collegiate Sub-Navigation */}
        <div className="hidden lg:block bg-white border-b border-surface-border shadow-card">
          <nav
            aria-label="Student portal navigation"
            className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1 overflow-x-auto"
          >
            {STUDENT_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'relative flex items-center gap-2 px-4 py-3.5 text-sm font-medium transition-colors whitespace-nowrap',
                      isActive
                        ? 'text-charcoal font-semibold'
                        : 'text-slate-500 hover:text-indigo-800'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0',
                          isActive ? 'text-violet-600' : 'text-slate-400'
                        )}
                      />
                      <span>{item.label}</span>
                      {isActive && (
                        <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-full bg-violet-600" />
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-indigo-950/60 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full bg-indigo-900 text-white shadow-elevated z-10 flex flex-col">
            <div className="h-16 px-5 border-b border-indigo-800 flex items-center justify-between">
              <Logo to="/student/dashboard" size="md" theme="dark" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-lg text-indigo-100 hover:bg-indigo-800 hover:text-white"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {STUDENT_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-violet-600/20 text-white border border-sky-500/30 font-semibold'
                          : 'text-indigo-100 hover:bg-indigo-800 hover:text-white'
                      )
                    }
                  >
                    <Icon className="h-4 w-4 text-sky-300" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="p-3 border-t border-indigo-800">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  handleLogout();
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-indigo-700 bg-indigo-800 px-3.5 py-2.5 text-xs font-semibold text-indigo-100 hover:bg-rose-600/20 hover:text-rose-200"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        <Outlet />
      </main>

      <footer className="border-t border-surface-border bg-white mt-auto">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            <strong className="text-indigo-800">CampusConnect</strong> · College Opportunity &amp; Campus Portal
          </span>
          <span>External listings redirect to the original organiser&apos;s website.</span>
        </div>
      </footer>
    </div>
  );
}
