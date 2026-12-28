import { NavLink, Link } from 'react-router-dom';
import { X, ArrowLeftRight, LogOut } from 'lucide-react';
import Logo from '../common/Logo';
import { cn } from '../../utils/cn';

/**
 * Reusable Sidebar component shared by Student and Admin workspaces.
 * Features a left indigo accent bar on the active item (inspired by Reference 1).
 */
export default function Sidebar({
  navGroups = [],
  footerSwitch,
  footerAction,
  mobileOpen,
  onClose,
  roleLabel,
}) {
  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-surface-border">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-surface-border shrink-0">
        <Logo to="/" size="md" />
        <button
          type="button"
          onClick={onClose}
          className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Role indicator */}
      {roleLabel && (
        <div className="px-5 pt-4 pb-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-canvas border border-surface-border px-2.5 py-1 text-[11px] font-semibold text-slate-600">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
            {roleLabel}
          </span>
        </div>
      )}

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-6">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {group.label}
            </p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cn(
                          'relative group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-brand-50 text-brand-700 font-semibold'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span className="absolute -left-3 top-2 bottom-2 w-1 rounded-r-full bg-brand-600" />
                          )}
                          <Icon
                            className={cn(
                              'h-[18px] w-[18px] shrink-0 transition-colors',
                              isActive
                                ? 'text-brand-600'
                                : 'text-slate-400 group-hover:text-slate-600'
                            )}
                          />
                          <span className="truncate">{item.label}</span>
                          {item.badge && (
                            <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer role switch or sign-out action */}
      {(footerSwitch || footerAction) && (
        <div className="p-3 border-t border-surface-border shrink-0 space-y-2">
          {footerSwitch && (
            <Link
              to={footerSwitch.to}
              onClick={onClose}
              className="flex items-center justify-between gap-2 rounded-xl border border-surface-border bg-surface-subtle px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:border-slate-300 transition-colors"
            >
              <span className="flex items-center gap-2 truncate">
                <ArrowLeftRight className="h-3.5 w-3.5 text-brand-600 shrink-0" />
                <span className="truncate">{footerSwitch.label}</span>
              </span>
            </Link>
          )}
          {footerAction && (
            <button
              type="button"
              onClick={() => {
                onClose?.();
                footerAction.onClick();
              }}
              className="w-full flex items-center gap-2 rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{footerAction.label}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0 z-20">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-elevated z-10">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
