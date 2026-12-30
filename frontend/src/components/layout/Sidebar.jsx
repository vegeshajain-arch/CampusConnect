import { NavLink, Link } from 'react-router-dom';
import { X, LogOut } from 'lucide-react';
import Logo from '../common/Logo';
import { cn } from '../../utils/cn';

/**
 * Authoritative Navy vertical command rail used by the Admin Console.
 */
export default function Sidebar({
  navGroups = [],
  footerAction,
  mobileOpen,
  onClose,
  roleLabel,
}) {
  const sidebarContent = (
    <div className="flex h-full flex-col bg-indigo-900 text-indigo-100 border-r border-indigo-800">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-indigo-800 shrink-0">
        <Logo to="/" size="md" theme="dark" />
        <button
          type="button"
          onClick={onClose}
          className="lg:hidden rounded-lg p-1.5 text-indigo-100 hover:bg-indigo-800 hover:text-white"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Console identity badge */}
      {roleLabel && (
        <div className="px-5 pt-4 pb-2">
          <span className="inline-flex items-center gap-2 rounded-lg bg-indigo-800/90 border border-indigo-700 px-3 py-1.5 text-[11px] font-semibold text-sky-300 tracking-wide uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
            {roleLabel}
          </span>
        </div>
      )}

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-6">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-indigo-300">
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
                          'relative group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                          isActive
                            ? 'bg-violet-600/20 text-white font-semibold border border-sky-500/30'
                            : 'text-indigo-100 hover:bg-indigo-800 hover:text-white border border-transparent'
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span className="absolute -left-3 top-2.5 bottom-2.5 w-1 rounded-r-full bg-sky-400" />
                          )}
                          <Icon
                            className={cn(
                              'h-[18px] w-[18px] shrink-0 transition-colors',
                              isActive
                                ? 'text-sky-300'
                                : 'text-indigo-300 group-hover:text-sky-300'
                            )}
                          />
                          <span className="truncate">{item.label}</span>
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

      {/* Footer sign-out action */}
      {footerAction && (
        <div className="p-3 border-t border-indigo-800 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose?.();
              footerAction.onClick();
            }}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-indigo-700 bg-indigo-800/80 px-3.5 py-2.5 text-xs font-semibold text-indigo-100 hover:bg-rose-600/20 hover:text-rose-200 hover:border-rose-500/40 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{footerAction.label}</span>
          </button>
          <p className="mt-3 text-center text-[10px] text-indigo-300">
            CampusConnect · Admin Console
          </p>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0 z-20">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-indigo-950/60 backdrop-blur-[2px]"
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
