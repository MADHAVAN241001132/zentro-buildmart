import Link from 'next/link';
import { PageHeader } from '@/components/owner/page-header';
import { ConfirmSubmit } from '@/components/owner/confirm-submit';
import { EmptyState } from '@/components/ui/empty-state';
import { buttonClass } from '@/components/ui/button';
import { CountTrendChart } from '@/components/qr/count-trend-chart';
import { Card, rs } from '@/app/owner/(portal)/reports/report-views';
import { conversionText, netPaidPaise, type QrStoreRow } from '@/lib/qr/analytics';
import { buildRange, istDateOf, DATE_PRESETS, type DatePreset } from '@/lib/reports/report-math';
import { requireAdmin } from '@/lib/services/admin';
import { loadPlatformQrAnalytics, QrAnalyticsError } from '@/lib/services/qr-analytics';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { ensureShowroomQrAction } from '../stores/actions';
import { setShowroomQrActiveAction } from './actions';

export const dynamic = 'force-dynamic';

const PRESET_LABELS: Record<DatePreset, string> = { today: 'Today', '7d': 'Last 7 days', '30d': 'Last 30 days', mtd: 'Month to date', ytd: 'Year to date', custom: 'Custom' };

export default async function PlatformQrPage({ searchParams }: { searchParams: Promise<{ preset?: string; from?: string; to?: string; store?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const preset = (DATE_PRESETS.includes(sp.preset as DatePreset) ? sp.preset : '30d') as DatePreset;
  const built = buildRange(preset, istDateOf(new Date()), { from: sp.from ?? '', to: sp.to ?? '' });
  const storeFilter = sp.store && /^[0-9a-f-]{36}$/i.test(sp.store) ? sp.store : '';

  const supabase = await createSupabaseServerClient();
  const [{ data: stores }, { data: qrs }] = await Promise.all([
    supabase.from('stores').select('id, name, slug, status').order('name'),
    supabase.from('qr_codes').select('id, store_id, public_url, is_active').eq('target_type', 'showroom'),
  ]);
  const qrByStore = new Map((qrs ?? []).map((q) => [q.store_id as string, q]));

  if (!built.ok) return <EmptyState title="The dates are not valid" body={built.error} />;
  const range = built.range;

  let summary;
  let daily;
  let comparison: QrStoreRow[];
  try {
    const result = await loadPlatformQrAnalytics(storeFilter || null, range.fromDate, range.toDate);
    summary = result.summary;
    daily = result.daily;
    comparison = result.stores;
  } catch (error) {
    const message = error instanceof QrAnalyticsError ? error.message : 'The QR figures could not be loaded. Please try again.';
    return <EmptyState title="Platform QR analytics is unavailable" body={message} />;
  }
  const byStore = new Map(comparison.map((r) => [r.store_id, r]));
  const exportQuery = `preset=${preset}&from=${range.fromDate}&to=${range.toDate}${storeFilter ? `&store=${storeFilter}` : ''}`;

  return (
    <div className="grid min-w-0 gap-6">
      <PageHeader eyebrow="Platform" title="Platform QR" description="Tracked QR link openings and attributed orders for every store. These are tracked link openings, not verified physical scans." />

      <form method="get" className="grid gap-3 rounded-card border border-line bg-card p-4 text-sm" aria-label="Period and store">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:flex md:flex-wrap md:items-end">
          <label className="grid min-w-0 gap-1">Period
            <select name="preset" defaultValue={preset} className="w-full min-w-0 rounded-control border border-line bg-white px-2.5 py-1.5 md:w-auto">
              {DATE_PRESETS.map((p) => <option key={p} value={p}>{PRESET_LABELS[p]}</option>)}
            </select>
          </label>
          <label className="grid min-w-0 gap-1">From<input type="date" name="from" defaultValue={range.fromDate} className="w-full min-w-0 rounded-control border border-line bg-white px-2.5 py-1.5 md:w-auto" /></label>
          <label className="grid min-w-0 gap-1">To<input type="date" name="to" defaultValue={range.toDate} className="w-full min-w-0 rounded-control border border-line bg-white px-2.5 py-1.5 md:w-auto" /></label>
          <label className="grid min-w-0 gap-1">Store
            <select name="store" defaultValue={storeFilter} className="w-full min-w-0 max-w-full rounded-control border border-line bg-white px-2.5 py-1.5 md:w-auto">
              <option value="">All stores</option>
              {(stores ?? []).map((s) => <option key={s.id as string} value={s.id as string}>{s.name as string}</option>)}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className={buttonClass('secondary')}>Apply</button>
          <a className="text-sm font-medium text-burgundy underline" href={`/admin/qr/export?format=xlsx&${exportQuery}`}>Download Excel</a>
        </div>
      </form>
      <p className="text-sm text-ink-muted">Period: {range.fromDate} to {range.toDate}. {storeFilter ? 'Scope: one store.' : 'Scope: all stores.'}</p>

      <section className="grid gap-4 grid-cols-2 md:grid-cols-4" aria-label="Summary">
        <Card label="Recorded entries" value={String(summary.entries)} />
        <Card label="Unique guest sessions" value={String(summary.unique_sessions)} note="Estimate" />
        <Card label="Attributed orders" value={String(summary.attributed_orders)} note="Excludes cancelled" />
        <Card label="Conversion estimate" value={conversionText(summary.conversion_bps)} />
        <Card label="Paid attributed orders" value={String(summary.paid_orders)} />
        <Card label="Paid attributed value" value={rs(summary.paid_value_paise)} />
        <Card label="Net after refunds" value={rs(netPaidPaise(summary.paid_value_paise, summary.refunded_paise))} />
        <Card label="Entries today" value={String(summary.entries_today)} note={`Last 7 days ${summary.entries_last_7_days}`} />
      </section>

      <CountTrendChart label="Recorded entries per day, all stores in scope" points={daily.map((d) => ({ label: d.day, value: d.entries }))} />

      <section className="grid min-w-0 gap-3">
        <h2 className="font-display text-xl text-burgundy">Store comparison and QR codes</h2>
        {!stores || stores.length === 0 ? (
          <p className="text-sm text-ink-muted">No stores yet.</p>
        ) : (
          <>
            <ul className="grid min-w-0 gap-3 md:hidden">
              {stores.map((s) => {
                const row = byStore.get(s.id as string);
                const qr = qrByStore.get(s.id as string);
                return (
                  <li key={s.id as string} className="grid min-w-0 gap-3 rounded-card border border-line bg-card p-4 text-sm shadow-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link href={`/admin/stores/${s.id as string}`} className="break-words font-semibold text-burgundy underline">
                          {s.name as string}
                        </Link>
                        <p className="text-xs capitalize text-ink-muted">{s.status as string}</p>
                      </div>
                      {qr ? (
                        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${qr.is_active ? 'bg-success/10 text-success' : 'bg-cream text-ink-muted'}`}>
                          QR {qr.is_active ? 'Active' : 'Inactive'}
                        </span>
                      ) : null}
                    </div>
                    <dl className="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-line pt-2.5 text-xs">
                      <div>
                        <dt className="text-ink-muted">Recorded entries</dt>
                        <dd className="font-semibold text-ink">{row?.entries ?? 0}</dd>
                      </div>
                      <div>
                        <dt className="text-ink-muted">Sessions (est.)</dt>
                        <dd className="font-semibold text-ink">{row?.unique_sessions ?? 0}</dd>
                      </div>
                      <div>
                        <dt className="text-ink-muted">Attributed orders</dt>
                        <dd className="font-semibold text-ink">{row?.attributed_orders ?? 0}</dd>
                      </div>
                      <div>
                        <dt className="text-ink-muted">Paid orders</dt>
                        <dd className="font-semibold text-ink">{row?.paid_orders ?? 0}</dd>
                      </div>
                      <div>
                        <dt className="text-ink-muted">Paid value</dt>
                        <dd className="font-semibold text-ink">{rs(row?.paid_value_paise ?? 0)}</dd>
                      </div>
                      <div>
                        <dt className="text-ink-muted">Conversion est.</dt>
                        <dd className="font-semibold text-ink">{conversionText(row?.conversion_bps ?? null)}</dd>
                      </div>
                    </dl>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5">
                      {!qr ? (
                        <form action={ensureShowroomQrAction}>
                          <input type="hidden" name="id" value={s.id as string} />
                          <button type="submit" className={buttonClass('secondary')}>Generate QR</button>
                        </form>
                      ) : (
                        <form action={setShowroomQrActiveAction}>
                          <input type="hidden" name="id" value={qr.id as string} />
                          <input type="hidden" name="active" value={qr.is_active ? 'false' : 'true'} />
                          <ConfirmSubmit message={qr.is_active ? 'Deactivate this QR code? Scans will stop working.' : 'Activate this QR code?'}>
                            {qr.is_active ? 'Deactivate QR' : 'Activate QR'}
                          </ConfirmSubmit>
                        </form>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="hidden overflow-x-auto rounded-card border border-line bg-card md:block">
              <table className="min-w-full text-sm">
              <thead className="bg-cream text-left text-xs uppercase tracking-wide text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Store</th><th className="px-4 py-3 text-right">Entries</th><th className="px-4 py-3 text-right">Sessions (est.)</th>
                  <th className="px-4 py-3 text-right">Attributed orders</th><th className="px-4 py-3 text-right">Paid orders</th><th className="px-4 py-3 text-right">Paid value</th>
                  <th className="px-4 py-3 text-right">Conversion est.</th><th className="px-4 py-3">Showroom QR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {stores.map((s) => {
                  const row = byStore.get(s.id as string);
                  const qr = qrByStore.get(s.id as string);
                  return (
                    <tr key={s.id as string} className="align-top">
                      <td className="px-4 py-3 font-medium text-ink">
                        <Link href={`/admin/stores/${s.id as string}`} className="underline">{s.name as string}</Link>
                        <div className="text-xs capitalize text-ink-muted">{s.status as string}</div>
                      </td>
                      <td className="px-4 py-3 text-right">{row?.entries ?? 0}</td>
                      <td className="px-4 py-3 text-right">{row?.unique_sessions ?? 0}</td>
                      <td className="px-4 py-3 text-right">{row?.attributed_orders ?? 0}</td>
                      <td className="px-4 py-3 text-right">{row?.paid_orders ?? 0}</td>
                      <td className="px-4 py-3 text-right">{rs(row?.paid_value_paise ?? 0)}</td>
                      <td className="px-4 py-3 text-right">{conversionText(row?.conversion_bps ?? null)}</td>
                      <td className="px-4 py-3">
                        {!qr ? (
                          <form action={ensureShowroomQrAction}>
                            <input type="hidden" name="id" value={s.id as string} />
                            <button type="submit" className={buttonClass('secondary')}>Generate</button>
                          </form>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={qr.is_active ? 'text-success' : 'text-ink-muted'}>{qr.is_active ? 'Active' : 'Inactive'}</span>
                            <form action={setShowroomQrActiveAction}>
                              <input type="hidden" name="id" value={qr.id as string} />
                              <input type="hidden" name="active" value={qr.is_active ? 'false' : 'true'} />
                              <ConfirmSubmit message={qr.is_active ? 'Deactivate this QR code? Scans will stop working.' : 'Activate this QR code?'}>{qr.is_active ? 'Deactivate' : 'Activate'}</ConfirmSubmit>
                            </form>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
