import { cn } from '../../utils/cn';

const BADGE_VARIANTS = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200/70',
  brand: 'bg-brand-50 text-brand-700 border-brand-200/70',
  violet: 'bg-violet-50 text-violet-700 border-violet-200/70',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  warning: 'bg-amber-50 text-amber-700 border-amber-200/70',
  danger: 'bg-rose-50 text-rose-700 border-rose-200/70',
};

export default function Badge({ children, variant = 'neutral', dot = false, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap',
        BADGE_VARIANTS[variant],
        className
      )}
    >
      {dot && (
        <span
          className={cn(
            'h-1.5 w-1.5 rounded-full',
            variant === 'success' && 'bg-emerald-500',
            variant === 'brand' && 'bg-brand-600',
            variant === 'violet' && 'bg-violet-600',
            variant === 'warning' && 'bg-amber-500',
            variant === 'danger' && 'bg-rose-500',
            variant === 'neutral' && 'bg-slate-400'
          )}
        />
      )}
      {children}
    </span>
  );
}
