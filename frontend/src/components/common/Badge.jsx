import { cn } from '../../utils/cn';

const BADGE_VARIANTS = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200/80',
  navy: 'bg-indigo-800 text-white border-indigo-700',
  brand: 'bg-violet-50 text-violet-800 border-violet-200/80',
  teal: 'bg-violet-600 text-white border-violet-700',
  violet: 'bg-indigo-50 text-indigo-800 border-indigo-200/80',
  success: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
  warning: 'bg-amber-50 text-amber-800 border-amber-200/80',
  danger: 'bg-rose-50 text-rose-800 border-rose-200/80',
};

export default function Badge({ children, variant = 'neutral', dot = false, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap',
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral,
        className
      )}
    >
      {dot && (
        <span
          className={cn(
            'h-1.5 w-1.5 rounded-full',
            variant === 'success' && 'bg-emerald-500',
            (variant === 'brand' || variant === 'teal') && 'bg-sky-500',
            (variant === 'violet' || variant === 'navy') && 'bg-sky-400',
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
