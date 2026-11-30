import Link from 'next/link';
import type { DatePreset } from '@/lib/reports/report-math';

const LABELS: Record<Exclude<DatePreset, 'custom'>, string> = {
  today: 'Today',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  mtd: 'Month to date',
  ytd: 'Year to date',
};

/** Preset period links. Each keeps the section path; the period lives in the URL so exports match the page. */
export function PeriodLinks({ base, active, from, to }: { base: string; active: DatePreset; from?: string; to?: string }) {
  return (
    <div className="grid gap-3 rounded-card border border-line bg-card p-4 text-sm print:hidden">
      <nav aria-label="Period presets" className="flex flex-wrap gap-2">
        {(Object.keys(LABELS) as Exclude<DatePreset, 'custom'>[]).map((p) => (
          <Link
            key={p}
            href={`${base}?preset=${p}`}
            className={`rounded-control px-3 py-1.5 text-xs font-medium sm:text-sm ${active === p ? 'bg-burgundy text-cream' : 'border border-line bg-cream/60 text-ink hover:border-burgundy'}`}
          >
            {LABELS[p]}
          </Link>
        ))}
      </nav>
      <form method="get" action={base} className="grid grid-cols-1 gap-3 border-t border-line pt-3 sm:grid-cols-2 md:flex md:flex-wrap md:items-end">
        <input type="hidden" name="preset" value="custom" />
        <label className="grid min-w-0 gap-1 text-xs text-ink-muted">From
          <input type="date" name="from" defaultValue={from} required className="w-full min-w-0 rounded-control border border-line bg-cream px-3 py-2 text-sm text-ink" />
        </label>
        <label className="grid min-w-0 gap-1 text-xs text-ink-muted">To
          <input type="date" name="to" defaultValue={to} required className="w-full min-w-0 rounded-control border border-line bg-cream px-3 py-2 text-sm text-ink" />
        </label>
        <button type="submit" className="min-h-[40px] w-full rounded-control bg-burgundy px-4 py-2 text-sm font-semibold text-cream hover:bg-burgundy-deep sm:col-span-2 md:w-auto">
          Apply dates
        </button>
      </form>
    </div>
  );
}
