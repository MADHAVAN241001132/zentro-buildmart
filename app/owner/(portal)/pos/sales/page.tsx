import Link from 'next/link';
import { PageHeader } from '@/components/owner/page-header';
import { buttonClass } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusBadge } from '@/components/ui/status-badge';
import { formatINR } from '@/lib/money';
import { requireOwnerPermission } from '@/lib/services/owner';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { InvoicePreviewTrigger } from '@/components/invoices/invoice-preview-modal';

export const dynamic = 'force-dynamic';

interface SaleRow {
  id: string;
  order_number: string;
  created_at: string;
  customer_name: string;
  payment_method: string;
  payment_status: string;
  order_status: string;
  total_paise: number;
}

export default async function PosSalesPage() {
  await requireOwnerPermission('pos_billing');
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('orders')
    .select('id, order_number, created_at, customer_name, payment_method, payment_status, order_status, total_paise')
    .eq('channel', 'pos')
    .order('created_at', { ascending: false })
    .limit(200);
  const sales = (data ?? []) as SaleRow[];

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Point of sale"
        title="Sales history"
        description="Placed POS sales. Held and cancelled bills are listed under Bills, not here."
        actions={<Link href="/owner/pos" className={buttonClass('secondary')}>Back to bills</Link>}
      />
      {sales.length === 0 ? (
        <EmptyState title="No POS sales yet" body="Placed bills appear here with their invoice." />
      ) : (
        <>
          <ul className="grid gap-3 md:hidden">
            {sales.map((sale) => (
              <li key={sale.id} className="grid gap-3 rounded-card border border-line bg-card p-4 text-sm shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link href={`/owner/pos/sales/${sale.id}`} className="font-semibold text-burgundy underline-offset-2 hover:underline">
                      {sale.order_number}
                    </Link>
                    <p className="mt-0.5 text-ink">{sale.customer_name}</p>
                  </div>
                  <span className="shrink-0 font-semibold tabular-nums text-ink">{formatINR(sale.total_paise)}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 border-t border-line pt-2.5">
                  <StatusBadge status={sale.payment_status} />
                  <StatusBadge status={sale.order_status} />
                  <span className="text-xs capitalize text-ink-muted">{sale.payment_method}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-xs text-ink-muted">
                  <span>{new Date(sale.created_at).toLocaleString('en-IN')}</span>
                  {sale.payment_status === 'PAID' || sale.payment_status === 'PARTIALLY_REFUNDED' ? (
                    <InvoicePreviewTrigger orderId={sale.id} label="Print / PDF" compact />
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto rounded-card border border-line bg-card md:block">
            <table className="w-full text-sm">
              <thead className="bg-cream/60 text-left text-xs uppercase tracking-wide text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">When</th>
                  <th className="px-4 py-3 text-right">Invoice</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((sale) => (
                  <tr key={sale.id} className="border-t border-line">
                    <td className="px-4 py-3">
                      <Link href={`/owner/pos/sales/${sale.id}`} className="font-medium text-burgundy underline-offset-2 hover:underline">
                        {sale.order_number}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{sale.customer_name}</td>
                    <td className="px-4 py-3 capitalize">{sale.payment_method}</td>
                    <td className="px-4 py-3"><StatusBadge status={sale.payment_status} /></td>
                    <td className="px-4 py-3"><StatusBadge status={sale.order_status} /></td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatINR(sale.total_paise)}</td>
                    <td className="px-4 py-3 text-ink-muted">{new Date(sale.created_at).toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-right">
                      {sale.payment_status === 'PAID' || sale.payment_status === 'PARTIALLY_REFUNDED' ? (
                        <InvoicePreviewTrigger orderId={sale.id} label="Print / PDF" compact />
                      ) : (
                        <span className="text-xs text-ink-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
