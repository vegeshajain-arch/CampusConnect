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
    brand: 'bg-brand-50 text-brand-600 border-brand-100',
    violet: 'bg-violet-50 text-violet-600 border-violet-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    sky: 'bg-sky-50 text-sky-600 border-sky-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
  };

  return (
    <div className={cn('cc-card p-5 flex items-start justify-between gap-4', className)}>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500 truncate">{label}</p>
        <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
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
