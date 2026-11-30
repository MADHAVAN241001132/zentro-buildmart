import type { InvoiceData } from '@/lib/invoices/invoice-data';
import {
  amountInWordsINR,
  formatGstRate,
  formatPlainInr,
  formatQuantity,
  gstBreakdownByRate,
  isTaxInvoiceDocument,
} from '@/lib/invoices/invoice-math';

export type InvoicePaperFormat = 'a4' | 'a5' | 'thermal';

const CHANNEL_LABEL: Record<InvoiceData['channel'], string> = {
  online: 'Online Store',
  pos: 'Point of Sale',
};

const PAYMENT_LABEL: Record<InvoiceData['paymentMethod'], string> = {
  online: 'Online Payment',
  cash: 'Cash',
  credit: 'Store Credit',
};

const STATUS_LABEL: Record<string, string> = {
  PAID: 'Paid',
  PARTIALLY_REFUNDED: 'Partially Refunded',
  REFUNDED: 'Refunded',
  PENDING: 'Pending',
  CASH_PENDING: 'Cash Pending',
  PROCESSING: 'Processing',
  FAILED: 'Failed',
  EXPIRED: 'Expired',
};

function formatDateOnly(isoDate: string): string {
  const [year, month, day] = isoDate.split('-');
  return year && month && day ? `${day}-${month}-${year}` : isoDate;
}

function formatTimeIST(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

function inr(paise: number): string {
  return `₹${formatPlainInr(paise)}`;
}

export function InvoiceDocument({
  data,
  format = 'a4',
}: {
  data: InvoiceData;
  format?: InvoicePaperFormat;
}) {
  const isTax = isTaxInvoiceDocument(data.store.gstin, data.totals.taxPaise);
  const docTitle = isTax ? 'TAX INVOICE' : 'BILL / RECEIPT';
  const gstRows = gstBreakdownByRate(data.lines);
  const amountWords = amountInWordsINR(data.totals.totalPaise);
  const paymentStatusText = STATUS_LABEL[data.paymentStatus] ?? data.paymentStatus.replace(/_/g, ' ');
  const paymentMethodText = `${PAYMENT_LABEL[data.paymentMethod]}${data.paymentProvider === 'razorpay' ? ' (Razorpay)' : ''}`;

  if (format === 'thermal') {
    return (
      <article
        className="mx-auto w-[80mm] max-w-full bg-white p-3 font-mono text-[11px] leading-snug text-black shadow-sm print:m-0 print:w-[80mm] print:p-2 print:shadow-none"
        data-invoice-format="thermal"
      >
        <header className="border-b border-dashed border-neutral-400 pb-2 text-center">
          {data.store.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={data.store.logoUrl}
              alt={data.store.name}
              className="mx-auto mb-1.5 h-10 w-auto max-w-[120px] object-contain"
            />
          ) : null}
          <h1 className="text-sm font-bold uppercase tracking-wide">{data.store.name}</h1>
          {data.store.addressLines.length > 0 ? (
            <p className="mt-0.5 text-[10px] text-neutral-700">{data.store.addressLines.join(', ')}</p>
          ) : null}
          {data.store.phone || data.store.email ? (
            <p className="text-[10px] text-neutral-700">
              {[data.store.phone, data.store.email].filter(Boolean).join(' · ')}
            </p>
          ) : null}
          {data.store.gstin ? (
            <p className="text-[10px] font-semibold">GSTIN: {data.store.gstin}</p>
          ) : null}
          <p className="mt-1.5 border-t border-dashed border-neutral-300 pt-1 text-xs font-bold tracking-wider">
            {docTitle}
          </p>
        </header>

        <section className="grid gap-0.5 border-b border-dashed border-neutral-400 py-2 text-[10px]">
          <div className="flex justify-between">
            <span>No:</span>
            <span className="font-bold">{data.invoiceNumber}</span>
          </div>
          <div className="flex justify-between">
            <span>Date:</span>
            <span>
              {formatDateOnly(data.invoiceDate)} {formatTimeIST(data.orderDate)}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Order:</span>
            <span>{data.orderNumber}</span>
          </div>
          <div className="flex justify-between">
            <span>Customer:</span>
            <span className="font-semibold">{data.customer.name}</span>
          </div>
          {data.customer.mobile ? (
            <div className="flex justify-between">
              <span>Phone:</span>
              <span>{data.customer.mobile}</span>
            </div>
          ) : null}
          <div className="flex justify-between">
            <span>Payment:</span>
            <span>
              {paymentMethodText} ({paymentStatusText})
            </span>
          </div>
        </section>

        <section className="border-b border-dashed border-neutral-400 py-2">
          <div className="mb-1 flex justify-between border-b border-neutral-300 pb-1 text-[10px] font-bold uppercase">
            <span>Item</span>
            <span>Amount</span>
          </div>
          <div className="grid gap-1.5">
            {data.lines.map((line, idx) => (
              <div key={idx} className="grid gap-0.5 text-[10px]">
                <div className="font-semibold">
                  {idx + 1}. {line.name}
                </div>
                <div className="flex justify-between text-neutral-700">
                  <span>
                    {formatQuantity(line.quantity)} × {inr(line.unitPricePaise)}
                    {line.gstRateBps > 0 ? ` (GST ${formatGstRate(line.gstRateBps)})` : ''}
                  </span>
                  <span className="font-bold text-black">{inr(line.lineTotalPaise)}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-0.5 border-b border-dashed border-neutral-400 py-2 text-[10px]">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{inr(data.totals.subtotalPaise)}</span>
          </div>
          {data.totals.discountPaise > 0 ? (
            <div className="flex justify-between">
              <span>Discount</span>
              <span>-{inr(data.totals.discountPaise)}</span>
            </div>
          ) : null}
          <div className="flex justify-between">
            <span>Taxable Value</span>
            <span>{inr(data.totals.taxablePaise)}</span>
          </div>
          <div className="flex justify-between">
            <span>Total GST</span>
            <span>{inr(data.totals.taxPaise)}</span>
          </div>
          {data.totals.deliveryPaise > 0 ? (
            <div className="flex justify-between">
              <span>Delivery</span>
              <span>{inr(data.totals.deliveryPaise)}</span>
            </div>
          ) : null}
          <div className="mt-1 flex justify-between border-t border-neutral-400 pt-1 text-xs font-bold">
            <span>GRAND TOTAL</span>
            <span>{inr(data.totals.totalPaise)}</span>
          </div>
        </section>

        <p className="py-1.5 text-[9.5px] leading-tight text-neutral-700">
          <span className="font-semibold">In Words:</span> {amountWords}
        </p>

        <footer className="border-t border-dashed border-neutral-400 pt-2 text-center text-[9.5px] text-neutral-700">
          <p>Thank you for your business!</p>
          <p className="mt-1 font-semibold text-neutral-800">Powered by ZENTRO Networks</p>
        </footer>
      </article>
    );
  }

  const isA5 = format === 'a5';

  return (
    <article
      className={`mx-auto bg-white text-neutral-900 shadow-sm print:m-0 print:w-full print:shadow-none ${
        isA5 ? 'w-[148mm] max-w-full p-5 text-[11px] print:p-0' : 'w-[210mm] max-w-full p-8 text-xs print:p-0'
      }`}
      data-invoice-format={format}
    >
      {/* Section A: Store Branding & Section B: Invoice Identification */}
      <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#6A0D2A] pb-4">
        <div className="flex min-w-0 max-w-[60%] items-start gap-3">
          {data.store.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={data.store.logoUrl}
              alt={data.store.name}
              className={`shrink-0 rounded border border-neutral-200 bg-white object-contain p-1 ${
                isA5 ? 'h-12 w-12' : 'h-16 w-16'
              }`}
            />
          ) : null}
          <div className="min-w-0">
            <h1 className={`font-bold text-[#6A0D2A] ${isA5 ? 'text-lg' : 'text-2xl'}`}>{data.store.name}</h1>
            {data.store.addressLines.length > 0 ? (
              <p className="mt-0.5 text-[11px] leading-snug text-neutral-600">{data.store.addressLines.join(', ')}</p>
            ) : null}
            <p className="mt-0.5 text-[11px] text-neutral-600">
              {[data.store.phone ? `Tel: ${data.store.phone}` : null, data.store.email].filter(Boolean).join(' · ')}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-neutral-800">
              GSTIN: {data.store.gstin ?? 'Not Registered / Unspecified'}
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className={`font-bold tracking-wider text-[#6A0D2A] ${isA5 ? 'text-base' : 'text-xl'}`}>{docTitle}</p>
          <dl className="mt-1.5 grid grid-cols-[auto_auto] justify-end gap-x-3 gap-y-0.5 text-[11px]">
            <dt className="text-neutral-500">Invoice No:</dt>
            <dd className="font-bold text-neutral-900">{data.invoiceNumber}</dd>
            <dt className="text-neutral-500">Invoice Date:</dt>
            <dd className="font-medium">{formatDateOnly(data.invoiceDate)}</dd>
            <dt className="text-neutral-500">Invoice Time:</dt>
            <dd>{formatTimeIST(data.orderDate)} IST</dd>
            <dt className="text-neutral-500">Order Ref:</dt>
            <dd className="font-medium">{data.orderNumber}</dd>
          </dl>
        </div>
      </header>

      {/* Section C: Customer Information & Section G: Payment Information */}
      <section className="mt-4 grid grid-cols-2 gap-4 rounded border border-neutral-200 bg-neutral-50/70 p-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#6A0D2A]">Bill To</p>
          <p className="mt-1 text-sm font-bold text-neutral-900">{data.customer.name}</p>
          {data.customer.mobile ? <p className="text-[11px] text-neutral-700">Phone: {data.customer.mobile}</p> : null}
          {data.customer.email ? <p className="text-[11px] text-neutral-700">Email: {data.customer.email}</p> : null}
          {data.fulfilment === 'delivery' && data.deliveryAddress ? (
            <p className="mt-0.5 text-[11px] text-neutral-700">Delivery Address: {data.deliveryAddress}</p>
          ) : (
            <p className="mt-0.5 text-[11px] text-neutral-500">Fulfilment: {data.fulfilment === 'pickup' ? 'Store Pickup' : 'Delivery'}</p>
          )}
        </div>

        <div className="text-right">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#6A0D2A]">Transaction &amp; Payment</p>
          <dl className="mt-1 grid grid-cols-[auto_auto] justify-end gap-x-3 gap-y-0.5 text-[11px]">
            <dt className="text-neutral-500">Channel:</dt>
            <dd className="font-medium">{CHANNEL_LABEL[data.channel]}</dd>
            <dt className="text-neutral-500">Payment Method:</dt>
            <dd className="font-medium">{paymentMethodText}</dd>
            <dt className="text-neutral-500">Payment Status:</dt>
            <dd className={`font-bold ${data.paymentStatus === 'PAID' ? 'text-emerald-700' : 'text-amber-700'}`}>
              {paymentStatusText}
            </dd>
            {data.couponCode ? (
              <>
                <dt className="text-neutral-500">Coupon:</dt>
                <dd className="font-medium">{data.couponCode}</dd>
              </>
            ) : null}
          </dl>
        </div>
      </section>

      {/* Section D: Product and Item Details */}
      <section className="mt-4">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-y border-[#6A0D2A] bg-[#FFF4E6] text-[10px] font-bold uppercase tracking-wide text-[#6A0D2A]">
              <th className="px-2 py-2">#</th>
              <th className="px-2 py-2">Product / SKU / HSN</th>
              <th className="px-2 py-2 text-right">Qty</th>
              <th className="px-2 py-2 text-right">Unit Price</th>
              {!isA5 ? <th className="px-2 py-2 text-right">Discount</th> : null}
              <th className="px-2 py-2 text-right">Taxable</th>
              <th className="px-2 py-2 text-right">GST</th>
              <th className="px-2 py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {data.lines.map((line, index) => (
              <tr key={index} className="break-inside-avoid align-top">
                <td className="px-2 py-2 text-neutral-500">{index + 1}</td>
                <td className="px-2 py-2">
                  <div className="font-semibold text-neutral-900">{line.name}</div>
                  <div className="text-[10px] text-neutral-500">
                    {[line.variantLabel, `SKU: ${line.sku}`, line.hsnCode ? `HSN: ${line.hsnCode}` : null]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-right">{formatQuantity(line.quantity)}</td>
                <td className="whitespace-nowrap px-2 py-2 text-right">{inr(line.unitPricePaise)}</td>
                {!isA5 ? (
                  <td className="whitespace-nowrap px-2 py-2 text-right">{inr(line.discountPaise)}</td>
                ) : null}
                <td className="whitespace-nowrap px-2 py-2 text-right">{inr(line.taxablePaise)}</td>
                <td className="whitespace-nowrap px-2 py-2 text-right">
                  <div>{inr(line.taxPaise)}</div>
                  <div className="text-[10px] text-neutral-500">{formatGstRate(line.gstRateBps)}</div>
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-right font-semibold text-neutral-900">
                  {inr(line.lineTotalPaise)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Section E: Tax and Financial Summary & Section F: Amount in Words */}
      <section className="mt-5 grid break-inside-avoid gap-4 sm:grid-cols-[1.15fr_0.85fr]">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#6A0D2A]">GST Breakdown</p>
          <table className="mt-1.5 w-full border-collapse text-[10.5px]">
            <thead>
              <tr className="border-y border-neutral-300 bg-neutral-100 text-[#6A0D2A]">
                <th className="px-2 py-1 text-left">Rate</th>
                <th className="px-2 py-1 text-right">Taxable</th>
                <th className="px-2 py-1 text-right">CGST</th>
                <th className="px-2 py-1 text-right">SGST</th>
                <th className="px-2 py-1 text-right">Total GST</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {gstRows.map((row) => (
                <tr key={row.rateBps}>
                  <td className="px-2 py-1">{formatGstRate(row.rateBps)}</td>
                  <td className="px-2 py-1 text-right">{inr(row.taxablePaise)}</td>
                  <td className="px-2 py-1 text-right">{inr(row.cgstPaise)}</td>
                  <td className="px-2 py-1 text-right">{inr(row.sgstPaise)}</td>
                  <td className="px-2 py-1 text-right font-medium">{inr(row.taxPaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-3 rounded border border-neutral-200 bg-neutral-50 p-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">Amount in Words</p>
            <p className="mt-0.5 text-[11px] font-semibold text-neutral-900">{amountWords}</p>
          </div>
        </div>

        <div className="rounded border border-neutral-200 p-3">
          <dl className="grid grid-cols-[1fr_auto] gap-y-1.5 text-[11px]">
            <dt className="text-neutral-600">Subtotal</dt>
            <dd className="text-right font-medium">{inr(data.totals.subtotalPaise)}</dd>
            <dt className="text-neutral-600">Discount</dt>
            <dd className="text-right font-medium">-{inr(data.totals.discountPaise)}</dd>
            <dt className="text-neutral-600">Taxable Amount</dt>
            <dd className="text-right font-medium">{inr(data.totals.taxablePaise)}</dd>
            <dt className="text-neutral-600">Total GST</dt>
            <dd className="text-right font-medium">{inr(data.totals.taxPaise)}</dd>
            {data.totals.deliveryPaise > 0 ? (
              <>
                <dt className="text-neutral-600">Delivery Charges</dt>
                <dd className="text-right font-medium">{inr(data.totals.deliveryPaise)}</dd>
              </>
            ) : null}
          </dl>
          <div className="mt-2.5 flex items-center justify-between rounded bg-[#6A0D2A] px-3 py-2 text-sm font-bold text-[#FFF4E6]">
            <span>Grand Total</span>
            <span className="text-[#C9A45C]">{inr(data.totals.totalPaise)}</span>
          </div>
          {data.refundedPaise > 0 ? (
            <dl className="mt-2 grid grid-cols-[1fr_auto] gap-y-1 text-[11px]">
              <dt className="text-neutral-600">Refunded</dt>
              <dd className="text-right">{inr(data.refundedPaise)}</dd>
              <dt className="font-bold text-neutral-900">Net Paid</dt>
              <dd className="text-right font-bold">{inr(data.totals.totalPaise - data.refundedPaise)}</dd>
            </dl>
          ) : null}
        </div>
      </section>

      {/* Section H: Additional Information & Section I: ZENTRO Networks Branding */}
      <footer className="mt-6 break-inside-avoid border-t border-neutral-300 pt-3">
        <div className="flex flex-wrap items-end justify-between gap-4 text-[10px] text-neutral-600">
          <div className="max-w-[65%]">
            <p className="font-semibold text-neutral-800">Declaration &amp; Terms</p>
            <p>
              This is a computer-generated {isTax ? 'tax invoice' : 'bill / receipt'}. Refunds and exchanges are subject to the store&apos;s return policy.
            </p>
          </div>
          <div className="text-right">
            <p className="font-semibold text-neutral-800">For {data.store.name}</p>
            <p className="mt-5 border-t border-neutral-300 pt-1">Authorised Signatory</p>
          </div>
        </div>
        <p className="mt-3 border-t border-neutral-200 pt-2 text-center text-[10px] font-semibold tracking-wide text-neutral-500">
          Powered by ZENTRO Networks
        </p>
      </footer>
    </article>
  );
}
