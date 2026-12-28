import { Menu, Search, Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import Badge from '../common/Badge';

/**
 * Clean workspace top navigation bar shared across Student & Admin layouts.
 */
export default function Navbar({
  onMenuClick,
  searchPlaceholder = 'Search opportunities, events...',
  searchValue = '',
  onSearchChange,
  notificationsTo,
  profileTo,
  profileInitials = 'CC',
  profileName = 'Preview Mode',
  profileSub = 'Phase 1 UI',
  statusBadge,
}) {
  return (
    <header className="sticky top-0 z-10 h-16 bg-white/90 backdrop-blur-md border-b border-surface-border px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden rounded-xl border border-surface-border p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Unified search input (inspired by Reference 2) */}
        <div className="relative hidden sm:flex items-center w-full max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
          <input
            type="search"
            value={searchValue}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="w-full h-10 rounded-xl bg-surface-canvas border border-transparent pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 transition-all focus:bg-white focus:border-brand-300 focus:outline-none focus:ring-2 focus:ring-brand-500/10"
          />
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        {statusBadge || (
          <Badge variant="brand" dot className="hidden md:inline-flex">
            Phase 1 Preview
          </Badge>
        )}

        {notificationsTo && (
          <Link
            to={notificationsTo}
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-surface-border bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
            aria-label="Announcements"
          >
            <Bell className="h-4 w-4" />
          </Link>
        )}

        <Link
          to={profileTo || '#'}
          className="flex items-center gap-2.5 rounded-xl pl-1.5 pr-3 py-1 hover:bg-slate-50 transition-colors border border-transparent hover:border-surface-border"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-xs font-bold text-white">
            {profileInitials}
          </div>
          <div className="hidden md:block text-left leading-tight">
            <p className="text-xs font-semibold text-slate-900">{profileName}</p>
            <p className="text-[11px] text-slate-500">{profileSub}</p>
          </div>
        </Link>
      </div>
    </header>
  );
}
