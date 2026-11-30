import Link from 'next/link';
import { PageHeader } from '@/components/owner/page-header';
import { AdminAnalyticsCharts } from '@/components/admin/analytics-charts';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formatINR } from '@/lib/money';

export const dynamic = 'force-dynamic';

export default async function AnalyticsPage() {
  const supabase = await createSupabaseServerClient();
  const since = new Date();
  since.setUTCMonth(since.getUTCMonth() - 5, 1);
  since.setUTCHours(0, 0, 0, 0);

  const [{ data: paid }, { data: stores }, { data: orders }, { data: activeSubs }] = await Promise.all([
    supabase.from('payments').select('store_id, amount_paise, paid_at').eq('status', 'PAID').gte('paid_at', since.toISOString()).limit(20000),
    supabase.from('stores').select('id, name, status'),
    supabase.from('orders').select('store_id, total_paise, created_at').gte('created_at', since.toISOString()).limit(20000),
    supabase.from('subscriptions').select('id, store_id, status').eq('status', 'active'),
  ]);

  const monthKey = (iso: string) => iso.slice(0, 7);
  const byMonth = new Map<string, number>();
  const ordersByMonth = new Map<string, number>();
  const byStore = new Map<string, number>();
  const ordersByStore = new Map<string, number>();

  let totalCapturedPaise = 0;
  for (const p of paid ?? []) {
    const amount = Number(p.amount_paise);
    totalCapturedPaise += amount;
    const m = monthKey(p.paid_at as string);
    byMonth.set(m, (byMonth.get(m) ?? 0) + amount);
    byStore.set(p.store_id as string, (byStore.get(p.store_id as string) ?? 0) + amount);
  }

  for (const o of orders ?? []) {
    const m = monthKey(o.created_at as string);
    ordersByMonth.set(m, (ordersByMonth.get(m) ?? 0) + 1);
    ordersByStore.set(o.store_id as string, (ordersByStore.get(o.store_id as string) ?? 0) + 1);
  }

  const months: string[] = [];
  const cursor = new Date(since);
  for (let i = 0; i < 6; i++) {
    months.push(cursor.toISOString().slice(0, 7));
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }

  const storeName = new Map((stores ?? []).map((s) => [s.id as string, s.name as string]));
  const activeStoreCount = (stores ?? []).filter((s) => s.status === 'active').length;

  const monthlySeries = months.map((m) => ({
    month: m,
    revenueRupees: Math.round((byMonth.get(m) ?? 0) / 100),
    orderCount: ordersByMonth.get(m) ?? 0,
  }));

  const topStores = [...byStore.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([id, totalPaise]) => ({
      id,
      name: (storeName.get(id) ?? 'Unknown').slice(0, 18),
      fullName: storeName.get(id) ?? 'Unknown store',
      totalPaise,
      revenueRupees: Math.round(totalPaise / 100),
      orders: ordersByStore.get(id) ?? 0,
    }));

  return (
    <div className="grid min-w-0 gap-8">
      <PageHeader
        eyebrow="Platform Intelligence"
        title="Analytics"
        description="Captured online payments, order throughput, and store performance across the last six months."
      />

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <li className="rounded-card border border-line bg-card p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">6M Captured Online</p>
          <p className="mt-2 font-display text-2xl text-burgundy">{formatINR(totalCapturedPaise)}</p>
        </li>
        <li className="rounded-card border border-line bg-card p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">6M Total Orders</p>
          <p className="mt-2 font-display text-2xl text-ink">{(orders ?? []).length.toLocaleString('en-IN')}</p>
        </li>
        <li className="rounded-card border border-line bg-card p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Active Stores</p>
          <p className="mt-2 font-display text-2xl text-ink">{activeStoreCount}</p>
        </li>
        <li className="rounded-card border border-line bg-card p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Active Subscriptions</p>
          <p className="mt-2 font-display text-2xl text-ink">{(activeSubs ?? []).length}</p>
        </li>
      </ul>

      <AdminAnalyticsCharts monthly={monthlySeries} topStores={topStores} />

      <section className="grid min-w-0 gap-3">
        <h2 className="font-display text-2xl text-burgundy">Top stores breakdown</h2>
        {topStores.length === 0 ? (
          <p className="text-sm text-ink-muted">No captured payments in this period.</p>
        ) : (
          <>
            <ul className="grid gap-3 md:hidden">
              {topStores.map((s) => (
                <li key={s.id} className="grid gap-2.5 rounded-card border border-line bg-card p-4 text-sm shadow-xs">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-ink [overflow-wrap:anywhere]">{s.fullName}</p>
                    <Link href={`/admin/stores/${s.id}`} className="shrink-0 text-xs font-semibold text-burgundy underline">
                      View store
                    </Link>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 border-t border-line pt-2.5 text-xs">
                    <div><dt className="text-ink-muted">Orders (6M)</dt><dd className="font-medium tabular-nums">{s.orders}</dd></div>
                    <div><dt className="text-ink-muted">Captured Revenue</dt><dd className="font-semibold tabular-nums text-burgundy">{formatINR(s.totalPaise)}</dd></div>
                  </dl>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto rounded-card border border-line bg-card shadow-xs md:block">
              <table className="min-w-full text-sm">
                <thead className="bg-cream text-left text-xs uppercase tracking-wide text-ink-muted">
                  <tr>
                    <th className="px-4 py-3">Store</th>
                    <th className="px-4 py-3 text-right">Orders (6M)</th>
                    <th className="px-4 py-3 text-right">Captured Revenue</th>
                    <th className="px-4 py-3 text-right"><span className="sr-only">Manage</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {topStores.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-3 font-medium text-ink">{s.fullName}</td>
                      <td className="px-4 py-3 text-right text-ink-muted">{s.orders}</td>
                      <td className="px-4 py-3 text-right font-semibold text-burgundy">{formatINR(s.totalPaise)}</td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/admin/stores/${s.id}`} className="text-xs font-semibold text-burgundy underline">
                          View store
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
