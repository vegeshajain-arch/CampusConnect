import { cn } from '../../utils/cn';

/**
 * Underline tab switcher inspired by the clean SaaS navigation pattern
 * across all three design references.
 */
export default function Tabs({ tabs, activeTab, onChange, className }) {
  return (
    <div className={cn('flex items-center gap-6 border-b border-surface-border overflow-x-auto', className)}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative pb-3 text-sm font-medium transition-colors whitespace-nowrap flex items-center gap-2',
              isActive ? 'text-brand-700 font-semibold' : 'text-slate-500 hover:text-slate-800'
            )}
          >
            {tab.label}
            {typeof tab.count === 'number' && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums',
                  isActive ? 'bg-brand-50 text-brand-700' : 'bg-slate-100 text-slate-600'
                )}
              >
                {tab.count}
              </span>
            )}
            {isActive && (
              <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-brand-600" />
            )}
          </button>
        );
      })}
    </div>
  );
}
