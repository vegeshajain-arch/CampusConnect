import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

/**
 * Distinct university crest emblem for CampusConnect (Navy shield + Teal arch compass).
 * Supports light (on white/canvas) and dark (on deep navy headers/sidebars) themes.
 */
export default function Logo({ to = '/', size = 'md', theme = 'light', subtitle = false, className }) {
  const isDark = theme === 'dark';
  const iconSize = size === 'sm' ? 'h-8 w-8 rounded-lg' : size === 'lg' ? 'h-11 w-11 rounded-xl' : 'h-9 w-9 rounded-xl';
  const textSize = size === 'sm' ? 'text-[15px]' : size === 'lg' ? 'text-xl' : 'text-[17px]';

  const content = (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        className={cn(
          'inline-flex items-center justify-center shrink-0 border',
          isDark
            ? 'bg-violet-600/20 border-sky-400/30 text-sky-300'
            : 'bg-indigo-800 border-indigo-700 text-sky-300',
          iconSize
        )}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M12 3L4 7L12 11L20 7L12 3Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M6.5 9.5V15.2C6.5 16.9 9 18.5 12 18.5C15 18.5 17.5 16.9 17.5 15.2V9.5"
            stroke={isDark ? '#FFFFFF' : '#FFFFFF'}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="19.5" cy="11.5" r="1.4" fill="currentColor" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'font-display font-bold tracking-tight',
            isDark ? 'text-white' : 'text-charcoal',
            textSize
          )}
        >
          Campus<span className={isDark ? 'text-sky-300' : 'text-violet-700'}>Connect</span>
        </span>
        {subtitle && (
          <span
            className={cn(
              'text-[10px] font-medium mt-1 tracking-wider uppercase',
              isDark ? 'text-indigo-100' : 'text-slate-500'
            )}
          >
            Student Portal
          </span>
        )}
      </span>
    </span>
  );

  if (to) {
    return (
      <Link to={to} className="inline-flex items-center focus:outline-none">
        {content}
      </Link>
    );
  }

  return content;
}
