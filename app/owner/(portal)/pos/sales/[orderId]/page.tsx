import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/owner/page-header';
import { buttonClass } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { formatINR } from '@/lib/money';
import { requireOwnerPermission } from '@/lib/services/owner';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { uuidSchema } from '@/lib/validation/pos';
import { PrintButton } from './print-button';

export const dynamic = 'force-dynamic';

export default async function PosInvoicePage({ params }: { params: Promise<{ orderId: string }> }) {
  const owner = await requireOwnerPermission('pos_billing');
  const { orderId } = await params;
  if (!uuidSchema.safeParse(orderId).success) notFound();

  const supabase = await createSupabaseServerClient();
  const [{ data: order }, { data: items }, { data: store }] = await Promise.all([
    supabase
      .from('orders')
      .select('id, order_number, channel, created_at, customer_name, customer_mobile, payment_method, payment_status, order_status, subtotal_paise, discount_paise, taxable_paise, tax_paise, total_paise, invoices(invoice_number, invoice_date)')
      .eq('id', orderId)
      .maybeSingle(),
    supabase
      .from('order_items')
      .select('product_name_snapshot, variant_label_snapshot, sku_snapshot, hsn_code_snapshot, quantity, unit_price_paise, discount_paise, gst_rate_bps, taxable_paise, tax_paise, line_total_paise')
      .eq('order_id', orderId),
    supabase
      .from('stores')
      .select('name, logo_url, address_line, city, state, pincode, phone, email, gstin')
      .eq('id', owner.storeId)
      .maybeSingle(),
  ]);
  if (!order || order.channel !== 'pos') notFound();

  const invoice = Array.isArray(order.invoices) ? order.invoices[0] : order.invoices;
  const paid = order.payment_status === 'PAID';

  return (
    <div className="grid gap-6">
      <div className="print:hidden">
        <PageHeader
          eyebrow="Point of sale"
          title={invoice ? `Invoice ${invoice.invoice_number}` : `Order ${order.order_number}`}
          description={paid ? 'Payment received.' : 'Payment is not yet confirmed. An invoice is issued when payment is received.'}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={order.payment_status} />
              <Link href="/owner/pos/sales" className={buttonClass('ghost')}>All sales</Link>
              {invoice ? (
                <a href={`/owner/orders/${order.id}/invoice`} className={buttonClass('secondary')}>Download PDF invoice</a>
              ) : null}
              <PrintButton orderId={order.id} />
            </div>
          }
        />
      </div>

      <article className="grid min-w-0 gap-6 rounded-card border border-line bg-card p-4 sm:p-8 print:border-0 print:p-0">
        <header className="flex flex-wrap justify-between gap-4 border-b border-line pb-4">
          <div className="flex items-start gap-3">
            {store?.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={store.logo_url} alt={store.name ?? owner.storeName} className="h-14 w-14 rounded-control border border-line bg-white object-contain p-1" />
            ) : null}
            <div>
              <h2 className="font-display text-2xl text-burgundy">{store?.name ?? owner.storeName}</h2>
              <p className="text-xs font-semibold uppercase tracking-wide text-gold">Tax Invoice</p>
              {store?.address_line || store?.city ? (
                <p className="mt-1 text-xs text-ink-muted">
                  {[store.address_line, store.city, store.state, store.pincode].filter(Boolean).join(', ')}
                </p>
              ) : null}
              <p className="text-xs text-ink-muted">
                {[store?.phone ? `Tel: ${store.phone}` : null, store?.email, store?.gstin ? `GSTIN: ${store.gstin}` : null]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
          </div>
          <dl className="grid grid-cols-[auto_auto] gap-x-4 gap-y-1 text-sm">
            <dt className="text-ink-muted">Order</dt><dd>{order.order_number}</dd>
            <dt className="text-ink-muted">Invoice</dt><dd>{invoice?.invoice_number ?? 'Not issued yet'}</dd>
            <dt className="text-ink-muted">Date</dt><dd>{new Date(invoice?.invoice_date ?? order.created_at).toLocaleDateString('en-IN')}</dd>
            <dt className="text-ink-muted">Payment</dt><dd className="capitalize">{order.payment_method}</dd>
          </dl>
        </header>

        <div>
          <p className="text-xs uppercase tracking-wide text-ink-muted">Billed to</p>
          <p>{order.customer_name}{order.customer_mobile ? ` · ${order.customer_mobile}` : ''}</p>
        </div>

        <ul className="grid gap-2.5 md:hidden print:hidden">
          {(items ?? []).map((item, index: number) => (
            <li key={index} className="grid gap-2 rounded-control border border-line bg-cream/30 p-3 text-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium text-ink [overflow-wrap:anywhere]">{item.product_name_snapshot}</p>
                  <p className="text-xs text-ink-muted">{item.sku_snapshot} · {item.variant_label_snapshot}</p>
                </div>
                <span className="shrink-0 font-semibold tabular-nums text-burgundy">{formatINR(Number(item.line_total_paise))}</span>
              </div>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-1 border-t border-line pt-2 text-xs">
                <div><dt className="text-ink-muted">Qty × Rate</dt><dd className="tabular-nums">{Number(item.quantity)} × {formatINR(Number(item.unit_price_paise))}</dd></div>
                <div><dt className="text-ink-muted">HSN</dt><dd>{item.hsn_code_snapshot ?? '—'}</dd></div>
                <div><dt className="text-ink-muted">Taxable</dt><dd className="tabular-nums">{formatINR(Number(item.taxable_paise))}</dd></div>
                <div><dt className="text-ink-muted">GST ({(Number(item.gst_rate_bps) / 100).toFixed(2)}%)</dt><dd className="tabular-nums">{formatINR(Number(item.tax_paise))}</dd></div>
              </dl>
            </li>
          ))}
        </ul>

        <div className="hidden overflow-x-auto md:block print:block">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-ink-muted">
              <tr>
                <th className="py-2 pr-3">Item</th>
                <th className="py-2 pr-3">HSN</th>
                <th className="py-2 pr-3 text-right">Qty</th>
                <th className="py-2 pr-3 text-right">Rate</th>
                <th className="py-2 pr-3 text-right">Discount</th>
                <th className="py-2 pr-3 text-right">Taxable</th>
                <th className="py-2 pr-3 text-right">GST</th>
                <th className="py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {(items ?? []).map((item, index: number) => (
                <tr key={index} className="border-t border-line">
                  <td className="py-2 pr-3">
                    {item.product_name_snapshot}
                    <div className="text-xs text-ink-muted">{item.sku_snapshot} · {item.variant_label_snapshot}</div>
                  </td>
                  <td className="py-2 pr-3">{item.hsn_code_snapshot ?? '—'}</td>
                  <td className="py-2 pr-3 text-right">{Number(item.quantity)}</td>
                  <td className="py-2 pr-3 text-right">{formatINR(Number(item.unit_price_paise))}</td>
                  <td className="py-2 pr-3 text-right">{formatINR(Number(item.discount_paise))}</td>
                  <td className="py-2 pr-3 text-right">{formatINR(Number(item.taxable_paise))}</td>
                  <td className="py-2 pr-3 text-right">
                    {formatINR(Number(item.tax_paise))}
                    <div className="text-xs text-ink-muted">{(Number(item.gst_rate_bps) / 100).toFixed(2)}%</div>
                  </td>
                  <td className="py-2 text-right">{formatINR(Number(item.line_total_paise))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <dl className="ml-auto grid w-full max-w-sm grid-cols-[1fr_auto] gap-x-6 gap-y-1 text-sm">
          <dt className="text-ink-muted">Subtotal</dt><dd className="text-right">{formatINR(order.subtotal_paise)}</dd>
          <dt className="text-ink-muted">Discounts</dt><dd className="text-right">− {formatINR(order.discount_paise)}</dd>
          <dt className="text-ink-muted">Taxable value</dt><dd className="text-right">{formatINR(order.taxable_paise)}</dd>
          <dt className="text-ink-muted">GST</dt><dd className="text-right">{formatINR(order.tax_paise)}</dd>
          <dt className="border-t border-line pt-2 font-semibold text-burgundy">Total</dt>
          <dd className="border-t border-line pt-2 text-right font-semibold text-burgundy">{formatINR(order.total_paise)}</dd>
        </dl>

        <footer className="border-t border-line pt-3 text-center text-[11px] text-ink-muted">
          Powered by ZENTRO Networks
        </footer>
      </article>
    </div>
  );
}
