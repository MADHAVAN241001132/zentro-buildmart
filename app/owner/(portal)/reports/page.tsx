import Link from 'next/link';
import { PageHeader } from '@/components/owner/page-header';
import { PdfExportTrigger } from '@/components/owner/pdf-export-trigger';
import { buttonClass } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusBadge } from '@/components/ui/status-badge';
import { buildRange, istDateOf, paginate, percentText, trendBucket, type DatePreset } from '@/lib/reports/report-math';
import { requireOwnerPermission } from '@/lib/services/owner';
import {
  cleanFilters, couponUsage, filterOptions, groupSales, productSales, quotationFigures, reportSummary, reportTrend, slowMovers, stockStatus,
  type ProductRow,
} from '@/lib/services/reports';
import { Card, ChannelBars, PaymentDonut, Pager, SortHeader, TrendChart, rs } from './report-views';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 25;
const VIEWS = [
  { key: 'overview', label: 'Overview' },
  { key: 'sales', label: 'Sales and products' },
  { key: 'stock', label: 'Stock' },
  { key: 'coupons', label: 'Coupons and refunds' },
] as const;
const PRESETS: { key: DatePreset; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: 'Last 7 days' },
  { key: '30d', label: 'Last 30 days' },
  { key: 'mtd', label: 'Month to date' },
  { key: 'ytd', label: 'Year to date' },
];

type SP = { preset?: string; from?: string; to?: string; view?: string; category?: string; brand?: string; q?: string; sort?: string; dir?: string; page?: string };

function sortProducts(rows: ProductRow[], sort: string, dir: string): ProductRow[] {
  const key = (r: ProductRow) => {
    switch (sort) {
      case 'units': return r.units;
      case 'profit': return r.grossProfitPaise;
      case 'name': return r.name.toLowerCase();
      default: return r.taxablePaise;
    }
  };
  const sign = dir === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    if (ka < kb) return -1 * sign;
    if (ka > kb) return 1 * sign;
    return 0;
  });
}

export default async function OwnerReportsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const owner = await requireOwnerPermission('reports_exports');
  const sp = await searchParams;
  const preset = (PRESETS.map((p) => p.key) as string[]).includes(sp.preset ?? '') || sp.preset === 'custom' ? (sp.preset as DatePreset) : '30d';
  const built = buildRange(preset, istDateOf(new Date()), { from: sp.from ?? '', to: sp.to ?? '' });
  if (!built.ok) {
    return (
      <div className="grid gap-4">
        <PageHeader eyebrow="Reports" title="Reports" />
        <EmptyState title="Choose a valid period" body={built.error} />
      </div>
    );
  }
  const range = built.range;
  const filters = cleanFilters(sp.category, sp.brand);
  const view = (VIEWS.map((v) => v.key) as string[]).includes(sp.view ?? '') ? (sp.view as string) : 'overview';
  const q = (sp.q ?? '').trim().slice(0, 80);
  const sort = ['taxable', 'units', 'profit', 'name'].includes(sp.sort ?? '') ? (sp.sort as string) : 'taxable';
  const dir = sp.dir === 'asc' ? 'asc' : 'desc';
  const page = Math.max(1, Number(sp.page) || 1);
  const bucket = trendBucket(range);

  const base = `/owner/reports?preset=${range.preset}&from=${range.fromDate}&to=${range.toDate}&view=${view}${filters.categoryId ? `&category=${filters.categoryId}` : ''}${filters.brandId ? `&brand=${filters.brandId}` : ''}${q ? `&q=${encodeURIComponent(q)}` : ''}`;
  const exportQuery = `preset=${range.preset}&from=${range.fromDate}&to=${range.toDate}${filters.categoryId ? `&category=${filters.categoryId}` : ''}${filters.brandId ? `&brand=${filters.brandId}` : ''}`;

  const options = await filterOptions(owner.storeId);
  const quotes = await quotationFigures(owner.storeId, range);
  const summary = await reportSummary(owner.storeId, range);

  const exportLinks = (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
      <PdfExportTrigger module="reports" label="Business Overview PDF" />
      <div className="grid grid-cols-2 gap-2 sm:contents">
        <Link className={buttonClass('secondary', 'justify-center')} href={`/owner/reports/export?type=orders&format=pdf&${exportQuery}`}>Orders PDF</Link>
        <Link className={buttonClass('secondary', 'justify-center')} href={`/owner/reports/export?type=orders&format=xlsx&${exportQuery}`}>Orders Excel</Link>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:contents">
        <Link className={buttonClass('secondary', 'justify-center')} href={`/owner/reports/export?type=products&format=pdf&${exportQuery}`}>Products PDF</Link>
        <Link className={buttonClass('secondary', 'justify-center')} href={`/owner/reports/export?type=products&format=xlsx&${exportQuery}`}>Products Excel</Link>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:contents">
        <Link className={buttonClass('secondary', 'justify-center')} href={`/owner/reports/export?type=trend&format=pdf&${exportQuery}`}>Trend PDF</Link>
        <Link className={buttonClass('secondary', 'justify-center')} href={`/owner/reports/export?type=trend&format=xlsx&${exportQuery}`}>Trend Excel</Link>
      </div>
    </div>
  );

  return (
    <div className="grid min-w-0 gap-6">
      <PageHeader
        eyebrow="Reports"
        title="Business reports"
        description={`Period ${range.fromDate} to ${range.toDate} (India time). Totals are computed in the database over the whole period.`}
        actions={exportLinks}
      />

      <div className="grid gap-3 rounded-card border border-line bg-card p-4 text-sm">
        <nav aria-label="Date presets" className="flex flex-wrap gap-2">
          {PRESETS.map((item) => (
            <Link key={item.key} href={`/owner/reports?preset=${item.key}&view=${view}`} className={`rounded-control px-3 py-1.5 text-xs font-medium sm:text-sm ${range.preset === item.key ? 'bg-burgundy text-cream' : 'border border-line bg-cream/60 text-ink hover:border-burgundy'}`}>{item.label}</Link>
          ))}
        </nav>
        <form className="grid grid-cols-1 gap-3 border-t border-line pt-3 sm:grid-cols-2 md:flex md:flex-wrap md:items-end" action="/owner/reports">
          <input type="hidden" name="preset" value="custom" />
          <input type="hidden" name="view" value={view} />
          <label className="grid min-w-0 gap-1 text-xs text-ink-muted">From
            <input type="date" name="from" defaultValue={range.fromDate} className="w-full min-w-0 rounded-control border border-line bg-cream px-3 py-2 text-sm text-ink" />
          </label>
          <label className="grid min-w-0 gap-1 text-xs text-ink-muted">To
            <input type="date" name="to" defaultValue={range.toDate} className="w-full min-w-0 rounded-control border border-line bg-cream px-3 py-2 text-sm text-ink" />
          </label>
          <button className={buttonClass('primary', 'w-full sm:col-span-2 md:w-auto')}>Apply dates</button>
        </form>
      </div>

      <form className="grid grid-cols-1 gap-3 rounded-card border border-line bg-card p-4 text-sm sm:grid-cols-2 md:flex md:flex-wrap md:items-end" action="/owner/reports">
        <input type="hidden" name="preset" value={range.preset} />
        <input type="hidden" name="from" value={range.fromDate} />
        <input type="hidden" name="to" value={range.toDate} />
        <input type="hidden" name="view" value={view} />
        <label className="grid min-w-0 gap-1 text-xs text-ink-muted">Category
          <select name="category" defaultValue={filters.categoryId ?? ''} className="w-full min-w-0 rounded-control border border-line bg-cream px-3 py-2 text-sm text-ink">
            <option value="">All categories</option>
            {options.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="grid min-w-0 gap-1 text-xs text-ink-muted">Brand
          <select name="brand" defaultValue={filters.brandId ?? ''} className="w-full min-w-0 rounded-control border border-line bg-cream px-3 py-2 text-sm text-ink">
            <option value="">All brands</option>
            {options.brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
        <label className="grid min-w-0 gap-1 text-xs text-ink-muted sm:col-span-2 md:flex-1">Search product
          <input name="q" defaultValue={q} maxLength={80} placeholder="Name or SKU" className="w-full min-w-0 rounded-control border border-line bg-cream px-3 py-2 text-sm text-ink" />
        </label>
        <button className={buttonClass('secondary', 'w-full sm:col-span-2 md:w-auto')}>Apply Filter</button>
      </form>

      <nav className="flex flex-wrap gap-2 text-sm">
        {VIEWS.map((v) => (
          <Link key={v.key} href={`/owner/reports?preset=${range.preset}&from=${range.fromDate}&to=${range.toDate}&view=${v.key}${filters.categoryId ? `&category=${filters.categoryId}` : ''}${filters.brandId ? `&brand=${filters.brandId}` : ''}`}
            className={`rounded-control px-3 py-1.5 ${view === v.key ? 'bg-burgundy text-cream' : 'border border-line text-ink'}`}>{v.label}</Link>
        ))}
      </nav>

      {view === 'overview' ? (
        <section className="grid gap-6">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card label="Order value (incl. GST)" value={rs(summary.orderValuePaise)} note={`${summary.orderCount} orders, cancelled excluded`} />
            <Card label="Taxable sales" value={rs(summary.taxablePaise)} note={`GST ${rs(summary.gstPaise)} shown separately`} />
            <Card label="Collected revenue" value={rs(summary.collectedPaise)} note="Paid orders, including partly or fully refunded" />
            <Card label="Credit sales" value={rs(summary.creditSalesPaise)} note="Placed on account in this period" />
            <Card label="Outstanding credit" value={rs(summary.outstandingCreditPaise)} note="All time, credit orders not yet paid" />
            <Card label="Refunds" value={rs(summary.refundsPaise)} note={`${summary.refundCount} succeeded; ${summary.refundPendingCount} pending (${rs(summary.refundPendingPaise)})`} />
            <Card label="Cost of goods (historical)" value={rs(summary.cogsPaise)} note="Cost stored on each order line when it was sold" />
            <Card label="Gross profit" value={rs(summary.grossProfitPaise)} note="Taxable sales less historical cost, before refunds" />
            <Card label="Gross profit after refunds" value={rs(summary.refundAdjustedGrossProfitPaise)} note="Refunds deducted as lost revenue. Returned stock value is not recovered here, so this is conservative" />
            <Card label="Expenses" value={rs(summary.expensesPaise)} note="Expenses dated in the period" />
            <Card label="Net profit estimate" value={rs(summary.netProfitEstimatePaise)} note="Gross profit less expenses; not audited" />
            <Card label="Average order value" value={rs(summary.averageOrderValuePaise)} note="Order value divided by orders" />
            <Card label="Inventory valuation" value={rs(summary.inventoryValuationPaise)} note="Current on-hand stock at current cost" />
            <Card label="Quotation conversion" value={percentText(quotes.conversionRate)} note={`${quotes.converted} converted of ${quotes.sent} sent`} />
            <Card label="Discounts given" value={rs(summary.discountPaise)} note="Line and order discounts in the period" />
          </div>
          <p className="text-xs text-ink-muted">Collected revenue, credit sales and order value are separate measures. Refunds are never netted silently into revenue or profit; the refund-adjusted figure is shown on its own line.</p>
          <TrendChart points={await reportTrend(owner.storeId, range, bucket)} label={`Taxable sales by ${bucket === 'day' ? 'day' : bucket}`} />
          <div className="grid gap-4 md:grid-cols-2">
            <ChannelBars online={summary.onlineValuePaise} pos={summary.posValuePaise} />
            <PaymentDonut parts={[
              { label: 'Online', value: summary.payments.online.valuePaise },
              { label: 'Cash', value: summary.payments.cash.valuePaise },
              { label: 'Credit', value: summary.payments.credit.valuePaise },
            ]} />
          </div>
          <div className="grid gap-2 rounded-card border border-line bg-white p-4 text-sm md:max-w-xl">
            <h2 className="font-display text-lg text-burgundy">Quotation funnel</h2>
            <p>Requests {quotes.requests}, sent {quotes.sent}, accepted {quotes.accepted}, rejected {quotes.rejected}, expired {quotes.expired}, converted {quotes.converted}.</p>
            <p>Quotation value {rs(quotes.quotedValuePaise)}. Revenue from converted quotations {rs(quotes.convertedRevenuePaise)}.</p>
          </div>
        </section>
      ) : null}

      {view === 'sales' ? await SalesView({ storeId: owner.storeId, range, filters, q, sort, dir, page, base }) : null}
      {view === 'stock' ? await StockView({ storeId: owner.storeId, range, filters, page, base }) : null}
      {view === 'coupons' ? await CouponsView({ storeId: owner.storeId, range, summary }) : null}
    </div>
  );
}

async function SalesView({ storeId, range, filters, q, sort, dir, page, base }: {
  storeId: string; range: Parameters<typeof reportSummary>[1]; filters: ReturnType<typeof cleanFilters>; q: string; sort: string; dir: string; page: number; base: string;
}) {
  const [categories, brands, products, idle] = await Promise.all([
    groupSales(storeId, range, 'category', filters),
    groupSales(storeId, range, 'brand', filters),
    productSales(storeId, range, filters),
    slowMovers(storeId, range, filters),
  ]);
  const matching = q ? products.filter((p) => `${p.sku} ${p.name}`.toLowerCase().includes(q.toLowerCase())) : products;
  const sorted = sortProducts(matching, sort, dir);
  const pg = paginate(sorted, page, PAGE_SIZE);
  const tableBase = `${base}&sort=${sort}&dir=${dir}`;
  return (
    <section className="grid gap-8">
      <div className="grid gap-4 md:grid-cols-2">
        <GroupTable title="Category-wise sales" rows={categories} />
        <GroupTable title="Brand-wise sales" rows={brands} />
      </div>
      <div className="grid gap-2">
        <h2 className="font-display text-xl text-burgundy">Products (best sellers first by default)</h2>
        {pg.total === 0 ? <EmptyState title="No products sold" body="Nothing matches these filters in the period." /> : (
          <>
            <ul className="grid gap-3 md:hidden">
              {pg.items.map((row) => (
                <li key={row.sku} className="grid gap-2.5 rounded-card border border-line bg-white p-4 text-sm shadow-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink [overflow-wrap:anywhere]">{row.name}</p>
                    <p className="font-mono text-xs text-ink-muted">{row.sku}</p>
                  </div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-2.5 text-xs">
                    <div><dt className="text-ink-muted">Units</dt><dd className="font-medium tabular-nums">{row.units}</dd></div>
                    <div><dt className="text-ink-muted">Taxable sales</dt><dd className="font-medium tabular-nums">{rs(row.taxablePaise)}</dd></div>
                    <div><dt className="text-ink-muted">Cost</dt><dd className="font-medium tabular-nums">{rs(row.cogsPaise)}</dd></div>
                    <div><dt className="text-ink-muted">Gross profit</dt><dd className="font-semibold tabular-nums text-burgundy">{rs(row.grossProfitPaise)}</dd></div>
                  </dl>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto rounded-card border border-line bg-white md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-cream text-xs uppercase tracking-wide text-ink-muted">
                  <tr>
                    <th className="px-4 py-2">SKU</th>
                    <SortHeader base={base} label="Product" sortKey="name" current={sort} dir={dir} />
                    <SortHeader base={base} label="Units" sortKey="units" current={sort} dir={dir} align="right" />
                    <SortHeader base={base} label="Taxable sales" sortKey="taxable" current={sort} dir={dir} align="right" />
                    <th className="px-4 py-2 text-right">Cost</th>
                    <SortHeader base={base} label="Gross profit" sortKey="profit" current={sort} dir={dir} align="right" />
                  </tr>
                </thead>
                <tbody>
                  {pg.items.map((row) => (
                    <tr key={row.sku} className="border-t border-line">
                      <td className="px-4 py-2 font-mono text-xs">{row.sku}</td>
                      <td className="px-4 py-2">{row.name}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{row.units}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{rs(row.taxablePaise)}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{rs(row.cogsPaise)}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{rs(row.grossProfitPaise)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <Pager base={tableBase} page={pg.page} pages={pg.pages} />
      </div>
      <div className="grid gap-2">
        <h2 className="font-display text-xl text-burgundy">Slow-moving stock (in stock, not sold in this period)</h2>
        {idle.length === 0 ? <p className="text-sm text-ink-muted">No idle stock with these filters.</p> : (
          <>
            <ul className="grid gap-3 md:hidden">
              {idle.slice(0, 50).map((row) => (
                <li key={row.sku} className="grid gap-2 rounded-card border border-line bg-white p-4 text-sm shadow-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink [overflow-wrap:anywhere]">{row.name}{row.label ? ` (${row.label})` : ''}</p>
                    <p className="font-mono text-xs text-ink-muted">{row.sku}</p>
                  </div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-2 text-xs">
                    <div><dt className="text-ink-muted">On hand</dt><dd className="font-medium tabular-nums">{row.onHand}</dd></div>
                    <div><dt className="text-ink-muted">Value at cost</dt><dd className="font-medium tabular-nums">{rs(row.valueAtCostPaise)}</dd></div>
                    <div className="col-span-2"><dt className="text-ink-muted">Last sold</dt><dd className="font-medium">{row.lastSoldAt ? new Date(row.lastSoldAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' }) : 'Never'}</dd></div>
                  </dl>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto rounded-card border border-line bg-white md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-cream text-xs uppercase tracking-wide text-ink-muted">
                  <tr><th className="px-4 py-2">SKU</th><th className="px-4 py-2">Product</th><th className="px-4 py-2 text-right">On hand</th><th className="px-4 py-2 text-right">Value at cost</th><th className="px-4 py-2">Last sold</th></tr>
                </thead>
                <tbody>
                  {idle.slice(0, 50).map((row) => (
                    <tr key={row.sku} className="border-t border-line">
                      <td className="px-4 py-2 font-mono text-xs">{row.sku}</td>
                      <td className="px-4 py-2">{row.name}{row.label ? ` (${row.label})` : ''}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{row.onHand}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{rs(row.valueAtCostPaise)}</td>
                      <td className="px-4 py-2">{row.lastSoldAt ? new Date(row.lastSoldAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' }) : 'Never'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        {idle.length > 50 ? <p className="text-xs text-ink-muted">Showing 50 of {idle.length}. Export to Excel or PDF for every row.</p> : null}
      </div>
    </section>
  );
}

function GroupTable({ title, rows }: { title: string; rows: { id: string | null; name: string; units: number; taxablePaise: number; grossProfitPaise: number }[] }) {
  return (
    <div className="grid min-w-0 gap-2 rounded-card border border-line bg-white p-4">
      <h2 className="font-display text-lg text-burgundy">{title}</h2>
      {rows.length === 0 ? <p className="text-sm text-ink-muted">No sales.</p> : (
        <>
          <ul className="grid gap-2 md:hidden">
            {rows.map((r) => (
              <li key={r.id ?? r.name} className="grid gap-1.5 rounded-control border border-line bg-cream/30 p-3 text-xs">
                <p className="font-semibold text-sm text-ink [overflow-wrap:anywhere]">{r.name}</p>
                <div className="grid grid-cols-3 gap-2">
                  <div><span className="text-ink-muted">Units</span><p className="font-medium tabular-nums">{r.units}</p></div>
                  <div><span className="text-ink-muted">Taxable</span><p className="font-medium tabular-nums">{rs(r.taxablePaise)}</p></div>
                  <div><span className="text-ink-muted">Profit</span><p className="font-semibold tabular-nums text-burgundy">{rs(r.grossProfitPaise)}</p></div>
                </div>
              </li>
            ))}
          </ul>
          <table className="hidden w-full text-sm md:table">
            <thead className="text-xs uppercase text-ink-muted"><tr><th className="py-1 text-left">Name</th><th className="py-1 text-right">Units</th><th className="py-1 text-right">Taxable</th><th className="py-1 text-right">Gross profit</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id ?? r.name} className="border-t border-line">
                  <td className="py-1">{r.name}</td>
                  <td className="py-1 text-right tabular-nums">{r.units}</td>
                  <td className="py-1 text-right tabular-nums">{rs(r.taxablePaise)}</td>
                  <td className="py-1 text-right tabular-nums">{rs(r.grossProfitPaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}

async function StockView({ storeId, range, filters, page, base }: {
  storeId: string; range: Parameters<typeof reportSummary>[1]; filters: ReturnType<typeof cleanFilters>; page: number; base: string;
}) {
  const [rows, summary] = await Promise.all([stockStatus(storeId, filters), reportSummary(storeId, range)]);
  const counts: Record<string, number> = { OUT_OF_STOCK: 0, LOW_STOCK: 0, IN_STOCK: 0 };
  for (const r of rows) counts[r.status] = (counts[r.status] ?? 0) + 1;
  const pg = paginate(rows, page, PAGE_SIZE);
  return (
    <section className="grid gap-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card label="Out of stock" value={String(counts.OUT_OF_STOCK)} note="Available stock is zero or less" />
        <Card label="Low stock" value={String(counts.LOW_STOCK)} note="At or below the reorder level" />
        <Card label="In stock" value={String(counts.IN_STOCK)} />
        <Card label="Damaged units" value={String(summary.damagedUnits)} note="Recorded damaged stock" />
        <Card label="Inventory valuation" value={rs(summary.inventoryValuationPaise)} note="On-hand stock at current cost" />
      </div>
      {pg.total === 0 ? <EmptyState title="No stock rows" body="Nothing matches these filters." /> : (
        <>
          <ul className="grid gap-3 md:hidden">
            {pg.items.map((r) => (
              <li key={r.sku} className="grid gap-2.5 rounded-card border border-line bg-white p-4 text-sm shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink [overflow-wrap:anywhere]">{r.name}{r.label ? ` (${r.label})` : ''}</p>
                    <p className="font-mono text-xs text-ink-muted">{r.sku}</p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
                <dl className="grid grid-cols-3 gap-2 border-t border-line pt-2.5 text-xs">
                  <div><dt className="text-ink-muted">On hand</dt><dd className="font-medium tabular-nums">{r.onHand}</dd></div>
                  <div><dt className="text-ink-muted">Reserved</dt><dd className="font-medium tabular-nums">{r.reserved}</dd></div>
                  <div><dt className="text-ink-muted">Available</dt><dd className="font-semibold tabular-nums text-burgundy">{r.available}</dd></div>
                  <div><dt className="text-ink-muted">Damaged</dt><dd className="font-medium tabular-nums">{r.damaged}</dd></div>
                  <div><dt className="text-ink-muted">Reorder at</dt><dd className="font-medium tabular-nums">{r.reorderLevel}</dd></div>
                </dl>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto rounded-card border border-line bg-white md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-cream text-xs uppercase tracking-wide text-ink-muted">
                <tr><th className="px-4 py-2">SKU</th><th className="px-4 py-2">Product</th><th className="px-4 py-2 text-right">On hand</th><th className="px-4 py-2 text-right">Reserved</th><th className="px-4 py-2 text-right">Available</th><th className="px-4 py-2 text-right">Damaged</th><th className="px-4 py-2 text-right">Reorder at</th><th className="px-4 py-2">Status</th></tr>
              </thead>
              <tbody>
                {pg.items.map((r) => (
                  <tr key={r.sku} className="border-t border-line">
                    <td className="px-4 py-2 font-mono text-xs">{r.sku}</td>
                    <td className="px-4 py-2">{r.name}{r.label ? ` (${r.label})` : ''}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{r.onHand}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{r.reserved}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{r.available}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{r.damaged}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{r.reorderLevel}</td>
                    <td className="px-4 py-2"><StatusBadge status={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <Pager base={base} page={pg.page} pages={pg.pages} />
    </section>
  );
}

async function CouponsView({ storeId, range, summary }: { storeId: string; range: Parameters<typeof reportSummary>[1]; summary: Awaited<ReturnType<typeof reportSummary>> }) {
  const coupons = await couponUsage(storeId, range);
  return (
    <section className="grid gap-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card label="Discounts given" value={rs(summary.discountPaise)} note="On orders in the period" />
        <Card label="Refunds succeeded" value={rs(summary.refundsPaise)} note={`${summary.refundCount} refunds`} />
        <Card label="Refunds pending" value={rs(summary.refundPendingPaise)} note={`${summary.refundPendingCount} requests`} />
        <Card label="Refund-adjusted gross profit" value={rs(summary.refundAdjustedGrossProfitPaise)} note="Conservative; see Overview" />
      </div>
      <div className="grid gap-2">
        <h2 className="font-display text-xl text-burgundy">Coupon usage</h2>
        {coupons.length === 0 ? <p className="text-sm text-ink-muted">No coupons redeemed in this period.</p> : (
          <>
            <ul className="grid gap-3 md:hidden">
              {coupons.map((c) => (
                <li key={c.code} className="grid gap-2 rounded-card border border-line bg-white p-4 text-sm shadow-xs">
                  <p className="font-mono font-semibold text-burgundy">{c.code}</p>
                  <dl className="grid grid-cols-3 gap-2 border-t border-line pt-2 text-xs">
                    <div><dt className="text-ink-muted">Redemptions</dt><dd className="font-medium tabular-nums">{c.redemptions}</dd></div>
                    <div><dt className="text-ink-muted">Orders</dt><dd className="font-medium tabular-nums">{c.orders}</dd></div>
                    <div><dt className="text-ink-muted">Discount</dt><dd className="font-semibold tabular-nums">{rs(c.discountPaise)}</dd></div>
                  </dl>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto rounded-card border border-line bg-white md:block">
              <table className="w-full text-sm">
                <thead className="bg-cream text-xs uppercase tracking-wide text-ink-muted"><tr><th className="px-4 py-2 text-left">Code</th><th className="px-4 py-2 text-right">Redemptions</th><th className="px-4 py-2 text-right">Orders</th><th className="px-4 py-2 text-right">Discount given</th></tr></thead>
                <tbody>
                  {coupons.map((c) => (
                    <tr key={c.code} className="border-t border-line">
                      <td className="px-4 py-2 font-mono">{c.code}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{c.redemptions}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{c.orders}</td>
                      <td className="px-4 py-2 text-right tabular-nums">{rs(c.discountPaise)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

