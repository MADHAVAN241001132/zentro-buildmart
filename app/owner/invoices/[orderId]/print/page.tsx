import { notFound } from 'next/navigation';
import { InvoiceActionBar } from '@/components/invoices/invoice-action-bar';
import { InvoiceDocument, type InvoicePaperFormat } from '@/components/invoices/invoice-document';
import { InvoiceError, loadInvoiceForOrder } from '@/lib/invoices/invoice-data';
import { requireOwnerPermission } from '@/lib/services/owner';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { uuidSchema } from '@/lib/validation/pos';

export const dynamic = 'force-dynamic';

const VALID_FORMATS = new Set<InvoicePaperFormat>(['a4', 'a5', 'thermal']);

export default async function IsolatedOwnerInvoicePrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ format?: string; embed?: string; back?: string }>;
}) {
  const owner = await requireOwnerPermission('order_management');
  const { orderId } = await params;
  const sp = await searchParams;
  if (!uuidSchema.safeParse(orderId).success) notFound();

  const supabase = await createSupabaseServerClient();
  const { data: visible } = await supabase
    .from('orders')
    .select('id, store_id, channel')
    .eq('id', orderId)
    .maybeSingle();

  if (!visible || visible.store_id !== owner.storeId) notFound();

  const format: InvoicePaperFormat = VALID_FORMATS.has(sp.format as InvoicePaperFormat)
    ? (sp.format as InvoicePaperFormat)
    : 'a4';
  const isEmbedded = sp.embed === '1';
  const backHref = sp.back || (visible.channel === 'pos' ? `/owner/pos/sales/${orderId}` : '/owner/orders');

  let invoiceData;
  let loadError: string | null = null;
  try {
    invoiceData = await loadInvoiceForOrder(owner.storeId, orderId);
  } catch (err) {
    if (err instanceof InvoiceError) {
      loadError = err.message;
    } else {
      loadError = 'Unable to load invoice for this order.';
    }
  }

  return (
    <div className="min-h-screen bg-neutral-100 text-neutral-900 print:min-h-0 print:bg-white">
      {!isEmbedded ? <InvoiceActionBar orderId={orderId} format={format} backHref={backHref} /> : null}

      <main className={isEmbedded ? 'p-3 print:p-0' : 'p-4 sm:p-8 print:p-0'}>
        {invoiceData ? (
          <InvoiceDocument data={invoiceData} format={format} />
        ) : (
          <div className="mx-auto max-w-md rounded-card border border-line bg-white p-6 text-center shadow-sm print:hidden">
            <h1 className="font-display text-lg font-bold text-burgundy">Invoice Unavailable</h1>
            <p className="mt-2 text-sm text-ink-muted">{loadError}</p>
          </div>
        )}
      </main>
    </div>
  );
}
