'use client';

import type { ReactNode } from 'react';

/* ------------------------------------------------------------------ */
/*  ResponsiveTable — desktop table, mobile cards, zero duplication   */
/* ------------------------------------------------------------------ */

export interface Column<T> {
  /** Header label shown in the desktop `<th>` and as the mobile field label. */
  header: string;
  /** Extract the display value from the row object. */
  cell: (row: T) => ReactNode;
  /** Right-align the column (numbers, amounts). */
  align?: 'right';
  /** Hide this column from the mobile card (still shown on desktop). */
  desktopOnly?: boolean;
  /** Render as the card title (bold, top of card). Only one column should set this. */
  cardTitle?: boolean;
  /** Render as the card subtitle (small, below title). */
  cardSubtitle?: boolean;
  /** Class name to apply to the mobile value dd element. */
  mobileClassName?: string;
}

export interface ResponsiveTableProps<T> {
  /** Row data to display. */
  rows: T[];
  /** Column definitions. */
  columns: Column<T>[];
  /** Unique key extractor for each row. */
  rowKey: (row: T) => string;
  /** Optional actions rendered at the bottom of each mobile card and in a desktop "Actions" column. */
  rowActions?: (row: T) => ReactNode;
  /** Breakpoint below which cards are shown instead of a table. Default `md`. */
  breakpoint?: 'sm' | 'md' | 'lg';
  /** Additional className for the outer wrapper. */
  className?: string;
  /** Empty-state message when rows is empty. */
  emptyTitle?: string;
  emptyBody?: string;
}

const BP_HIDDEN: Record<string, string> = { sm: 'hidden sm:block', md: 'hidden md:block', lg: 'hidden lg:block' };
const BP_VISIBLE: Record<string, string> = { sm: 'sm:hidden', md: 'md:hidden', lg: 'lg:hidden' };

export function ResponsiveTable<T>({
  rows,
  columns,
  rowKey,
  rowActions,
  breakpoint = 'md',
  className = '',
  emptyTitle = 'No data',
  emptyBody = 'Nothing to display.',
}: ResponsiveTableProps<T>) {
  if (rows.length === 0) {
    return (
      <div className={`rounded-card border border-line bg-card px-6 py-10 text-center ${className}`}>
        <p className="font-display text-lg text-burgundy">{emptyTitle}</p>
        <p className="mt-1 text-sm text-ink-muted">{emptyBody}</p>
      </div>
    );
  }

  const titleCol = columns.find((c) => c.cardTitle);
  const subtitleCol = columns.find((c) => c.cardSubtitle);
  const detailCols = columns.filter((c) => !c.desktopOnly && !c.cardTitle && !c.cardSubtitle);

  return (
    <div className={className}>
      {/* ---- MOBILE CARDS ---- */}
      <ul className={`grid gap-3 ${BP_VISIBLE[breakpoint]}`}>
        {rows.map((row) => (
          <li key={rowKey(row)} className="rounded-card border border-line bg-card p-4 shadow-xs">
            {/* Title / subtitle */}
            {titleCol && (
              <p className="font-semibold text-ink [overflow-wrap:anywhere]">{titleCol.cell(row)}</p>
            )}
            {subtitleCol && (
              <p className="mt-0.5 text-xs text-ink-muted">{subtitleCol.cell(row)}</p>
            )}

            {/* Detail fields */}
            {detailCols.length > 0 && (
              <dl className={`${titleCol || subtitleCol ? 'mt-3 border-t border-line pt-3' : ''} grid grid-cols-2 gap-x-4 gap-y-2 text-sm`}>
                {detailCols.map((col) => (
                  <div key={col.header}>
                    <dt className="text-xs text-ink-muted">{col.header}</dt>
                    <dd className={`font-medium text-ink ${col.mobileClassName ?? ''}`}>{col.cell(row)}</dd>
                  </div>
                ))}
              </dl>
            )}

            {/* Actions */}
            {rowActions && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                {rowActions(row)}
              </div>
            )}
          </li>
        ))}
      </ul>

      {/* ---- DESKTOP TABLE ---- */}
      <div className={`overflow-x-auto rounded-card border border-line bg-card ${BP_HIDDEN[breakpoint]}`}>
        <table className="min-w-full text-sm">
          <thead className="bg-cream text-left text-xs uppercase tracking-wide text-ink-muted">
            <tr>
              {columns.map((col) => (
                <th key={col.header} scope="col" className={`px-4 py-3 ${col.align === 'right' ? 'text-right' : ''}`}>
                  {col.header}
                </th>
              ))}
              {rowActions && <th scope="col" className="px-4 py-3">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={rowKey(row)} className="align-top hover:bg-cream/40">
                {columns.map((col) => (
                  <td key={col.header} className={`px-4 py-3 ${col.align === 'right' ? 'text-right tabular-nums' : ''}`}>
                    {col.cell(row)}
                  </td>
                ))}
                {rowActions && <td className="px-4 py-3">{rowActions(row)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
