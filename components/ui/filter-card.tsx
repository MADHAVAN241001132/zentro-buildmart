import type { ReactNode } from 'react';

/* ------------------------------------------------------------------ */
/*  FilterCard — responsive filter / form container                   */
/* ------------------------------------------------------------------ */

/**
 * A responsive card container for filters and date selectors.
 * On mobile, fields stack into a single column.
 * On larger screens, fields flow into a balanced grid/flex row.
 */
export function FilterCard({
  children,
  method = 'get',
  action,
  ariaLabel = 'Filters',
  trailing,
}: {
  children: ReactNode;
  method?: 'get' | 'post';
  action?: string;
  ariaLabel?: string;
  /** Trailing content (buttons, export links) placed after fields. */
  trailing?: ReactNode;
}) {
  return (
    <form
      method={method}
      action={action}
      aria-label={ariaLabel}
      className="grid gap-3 rounded-card border border-line bg-card p-4"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:flex md:flex-wrap md:items-end">
        {children}
      </div>
      {trailing && (
        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-3">
          {trailing}
        </div>
      )}
    </form>
  );
}

/**
 * Individual filter field wrapper.
 * Ensures consistent sizing and labelling.
 */
export function FilterField({
  label,
  children,
  className = '',
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`grid min-w-0 gap-1 text-xs text-ink-muted ${className}`}>
      {label}
      {children}
    </label>
  );
}

/** Consistent input styling for filter fields. */
export const filterInputClass =
  'w-full min-w-0 rounded-control border border-line bg-cream px-3 py-2 text-sm text-ink';

/** Consistent select styling for filter fields. */
export const filterSelectClass =
  'w-full min-w-0 rounded-control border border-line bg-cream px-3 py-2 text-sm text-ink';
