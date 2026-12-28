import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

/**
 * Clean geometric CampusConnect brand mark (two interlocking arc nodes
 * representing campus + opportunities converging on one platform).
 */
export default function Logo({ to = '/', size = 'md', subtitle = false, className }) {
  const iconSize = size === 'sm' ? 'h-8 w-8 rounded-lg' : size === 'lg' ? 'h-10 w-10 rounded-xl' : 'h-9 w-9 rounded-xl';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-[17px]';

  const content = (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        className={cn(
          'inline-flex items-center justify-center bg-brand-600 text-white shadow-soft shrink-0',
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
            d="M8.5 7.5C6.01472 7.5 4 9.51472 4 12C4 14.4853 6.01472 16.5 8.5 16.5H10.5"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path
            d="M15.5 16.5C17.9853 16.5 20 14.4853 20 12C20 9.51472 17.9853 7.5 15.5 7.5H13.5"
            stroke="#C7D2FE"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <circle cx="12" cy="12" r="2.2" fill="currentColor" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className={cn('font-bold tracking-tight text-slate-900', textSize)}>
          Campus<span className="text-brand-600">Connect</span>
        </span>
        {subtitle && (
          <span className="text-[10px] font-medium text-slate-500 mt-1 tracking-wide">
            One Platform. Every Opportunity.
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
