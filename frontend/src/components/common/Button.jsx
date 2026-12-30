import { cn } from '../../utils/cn';

const VARIANT_CLASSES = {
  primary:
    'bg-violet-600 text-white hover:bg-violet-700 active:bg-violet-800 shadow-soft focus-visible:ring-sky-500',
  navy:
    'bg-indigo-800 text-white hover:bg-indigo-700 active:bg-indigo-900 shadow-card focus-visible:ring-indigo-600',
  secondary:
    'bg-white text-indigo-800 border border-surface-border hover:bg-indigo-50/60 hover:border-indigo-200 shadow-card focus-visible:ring-indigo-400',
  subtle:
    'bg-violet-50 text-violet-800 border border-violet-200/60 hover:bg-violet-100 focus-visible:ring-sky-500',
  ghost:
    'bg-transparent text-indigo-700 hover:bg-indigo-50 hover:text-charcoal focus-visible:ring-indigo-300',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700 shadow-card focus-visible:ring-rose-500',
};

const SIZE_CLASSES = {
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4 text-sm rounded-xl gap-2',
  lg: 'h-11 px-5 text-sm rounded-xl gap-2',
  pill: 'h-9 px-4 text-xs rounded-full gap-1.5',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  icon: Icon,
  iconRight: IconRight,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center font-semibold transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        className
      )}
      {...props}
    >
      {Icon && <Icon className={cn(size === 'sm' || size === 'pill' ? 'w-3.5 h-3.5' : 'w-4 h-4')} />}
      {children}
      {IconRight && (
        <IconRight className={cn(size === 'sm' || size === 'pill' ? 'w-3.5 h-3.5' : 'w-4 h-4')} />
      )}
    </button>
  );
}
