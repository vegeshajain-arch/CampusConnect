import { cn } from '../../utils/cn';

export default function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'brand',
  className,
}) {
  const toneStyles = {
    brand: 'bg-violet-50 text-violet-700 border-violet-200/60',
    navy: 'bg-indigo-50 text-indigo-800 border-indigo-200/60',
    violet: 'bg-indigo-50 text-indigo-800 border-indigo-200/60',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200/60',
    sky: 'bg-sky-50 text-sky-700 border-sky-200/60',
    amber: 'bg-amber-50 text-amber-700 border-amber-200/60',
  };

  const accentBorder = {
    brand: 'border-t-sky-500',
    navy: 'border-t-indigo-800',
    violet: 'border-t-indigo-700',
    emerald: 'border-t-emerald-500',
    sky: 'border-t-sky-500',
    amber: 'border-t-amber-500',
  };

  return (
    <div
      className={cn(
        'cc-card border-t-[3px] p-5 flex items-start justify-between gap-4',
        accentBorder[tone] || accentBorder.brand,
        className
      )}
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 truncate">
          {label}
        </p>
        <p className="mt-2 font-display text-2xl sm:text-[26px] font-bold tracking-tight text-charcoal tabular-nums">
          {value}
        </p>
        {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      </div>
      {Icon && (
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
            toneStyles[tone] || toneStyles.brand
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      )}
    </div>
  );
}
