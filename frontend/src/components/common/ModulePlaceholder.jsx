import { Link } from 'react-router-dom';
import { PageHeader } from './PageHeader';
import EmptyState from './EmptyState';
import Badge from './Badge';
import Button from './Button';

/**
 * Consistent Phase 1 placeholder template for upcoming feature pages.
 */
export default function ModulePlaceholder({
  title,
  subtitle,
  phase = 'Phase 2',
  icon,
  emptyTitle,
  emptyDescription,
  plannedItems = [],
  backTo,
  backLabel = 'Back to Dashboard',
  headerActions,
}) {
  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        subtitle={subtitle}
        badge={
          <Badge variant="brand" dot>
            {phase}
          </Badge>
        }
        actions={
          headerActions ||
          (backTo && (
            <Link to={backTo}>
              <Button variant="secondary">{backLabel}</Button>
            </Link>
          ))
        }
      />

      <EmptyState
        icon={icon}
        badge={`Scheduled for ${phase}`}
        title={emptyTitle}
        description={emptyDescription}
      />

      {plannedItems.length > 0 && (
        <div className="cc-card p-6">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">
            Planned capabilities for this module
          </h2>
          <ul className="grid sm:grid-cols-2 gap-2.5 text-sm text-slate-600">
            {plannedItems.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-brand-600 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
