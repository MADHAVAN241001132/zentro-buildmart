'use client';

import { useActionState } from 'react';
import { Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormMessage } from '@/components/ui/form-message';
import { formatINR } from '@/lib/money';
import { saveBillAction, type PosState } from '../actions';

export interface EditorLine {
  variantId: string;
  sku: string;
  label: string;
  productName: string;
  imageUrl?: string | null;
  quantity: number;
  discountPaise: number;
  unitPricePaise: number;
  lineTotalPaise: number | null;
}

export interface CustomerOption {
  id: string;
  full_name: string;
  is_credit_approved: boolean;
}

const INITIAL: PosState = { ok: false };
const FIELD = 'w-full min-w-0 rounded-control border border-line bg-card px-3 py-2 text-sm';

export function BillEditor({
  billId,
  editable,
  customerId,
  note,
  customers,
  lines,
}: {
  billId: string;
  editable: boolean;
  customerId: string | null;
  note: string | null;
  customers: CustomerOption[];
  lines: EditorLine[];
}) {
  const [state, action, pending] = useActionState(saveBillAction, INITIAL);

  if (!editable) {
    return (
      <section className="grid min-w-0 gap-3 rounded-card border border-line bg-card p-4 sm:p-5">
        <ReadOnlyTable lines={lines} />
        {note ? <p className="text-sm text-ink-muted">Note: {note}</p> : null}
      </section>
    );
  }

  return (
    <form action={action} className="grid min-w-0 gap-4 rounded-card border border-line bg-card p-4 sm:p-5" noValidate>
      <input type="hidden" name="billId" value={billId} />
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid min-w-0 gap-1 text-sm">
          Customer
          <select name="customerId" defaultValue={customerId ?? ''} className={FIELD}>
            <option value="">Walk-in customer</option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.full_name}{customer.is_credit_approved ? ' (credit approved)' : ''}
              </option>
            ))}
          </select>
        </label>
        <label className="grid min-w-0 gap-1 text-sm">
          Note
          <input name="note" defaultValue={note ?? ''} maxLength={300} className={FIELD} />
        </label>
      </div>

      {lines.length === 0 ? (
        <p className="text-sm text-ink-muted">No items yet. Scan a SKU or search for a product above.</p>
      ) : (
        <>
          {/* Mobile item cards */}
          <ul className="grid gap-3 md:hidden">
            {lines.map((line) => (
              <li key={line.variantId} className="grid gap-3 rounded-control border border-line bg-cream/30 p-3.5 text-sm">
                <div className="flex items-start gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-control border border-line bg-cream/60">
                    {line.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={line.imageUrl} alt={line.productName} className="h-full w-full object-cover" />
                    ) : (
                      <Package className="h-5 w-5 text-ink-muted" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-ink [overflow-wrap:anywhere]">{line.productName}</p>
                    <p className="text-xs text-ink-muted">{line.sku} · {line.label}</p>
                    <p className="mt-1 text-xs text-ink-muted">Unit: {formatINR(line.unitPricePaise)}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-semibold tabular-nums text-burgundy">
                      {line.lineTotalPaise === null ? '—' : formatINR(line.lineTotalPaise)}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 border-t border-line pt-2.5">
                  <label className="grid min-w-0 gap-1 text-xs text-ink-muted">
                    Qty
                    <input name={`qty:${line.variantId}`} defaultValue={line.quantity} inputMode="decimal" className={FIELD} />
                  </label>
                  <label className="grid min-w-0 gap-1 text-xs text-ink-muted">
                    Discount (₹)
                    <input name={`disc:${line.variantId}`} defaultValue={(line.discountPaise / 100).toFixed(2)} inputMode="decimal" className={FIELD} />
                  </label>
                </div>
                <label className="flex items-center gap-2 text-xs text-danger">
                  <input type="checkbox" name={`remove:${line.variantId}`} aria-label={`Remove ${line.productName}`} />
                  Remove item
                </label>
              </li>
            ))}
          </ul>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-ink-muted">
                <tr>
                  <th className="py-2 pr-3">Item</th>
                  <th className="py-2 pr-3 text-right">Unit price</th>
                  <th className="py-2 pr-3">Qty</th>
                  <th className="py-2 pr-3">Discount (₹)</th>
                  <th className="py-2 pr-3 text-right">Line total</th>
                  <th className="py-2">Remove</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((line) => (
                  <tr key={line.variantId} className="border-t border-line align-top">
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-control border border-line bg-cream/60">
                          {line.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={line.imageUrl} alt={line.productName} className="h-full w-full object-cover" />
                          ) : (
                            <Package className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-ink">{line.productName}</div>
                          <div className="text-xs text-ink-muted">{line.sku} · {line.label}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-3 text-right tabular-nums">{formatINR(line.unitPricePaise)}</td>
                    <td className="py-3 pr-3">
                      <input name={`qty:${line.variantId}`} defaultValue={line.quantity} inputMode="decimal" className="w-24 rounded-control border border-line bg-card px-3 py-2 text-sm" />
                    </td>
                    <td className="py-3 pr-3">
                      <input name={`disc:${line.variantId}`} defaultValue={(line.discountPaise / 100).toFixed(2)} inputMode="decimal" className="w-28 rounded-control border border-line bg-card px-3 py-2 text-sm" />
                    </td>
                    <td className="py-3 pr-3 text-right tabular-nums">{line.lineTotalPaise === null ? '—' : formatINR(line.lineTotalPaise)}</td>
                    <td className="py-3">
                      <input type="checkbox" name={`remove:${line.variantId}`} aria-label={`Remove ${line.productName}`} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <FormMessage ok={state.ok} message={state.message} />
      <div>
        <Button type="submit" variant="secondary" disabled={pending} className="w-full sm:w-auto">{pending ? 'Holding…' : 'Hold bill (save changes)'}</Button>
      </div>
    </form>
  );
}

function ReadOnlyTable({ lines }: { lines: EditorLine[] }) {
  if (lines.length === 0) return <p className="text-sm text-ink-muted">No items on this bill.</p>;
  return (
    <>
      <ul className="grid gap-2.5 md:hidden">
        {lines.map((line) => (
          <li key={line.variantId} className="flex items-start justify-between gap-3 rounded-control border border-line bg-cream/30 p-3 text-sm">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-control border border-line bg-cream/60">
                {line.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={line.imageUrl} alt={line.productName} className="h-full w-full object-cover" />
                ) : (
                  <Package className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <p className="font-medium text-ink [overflow-wrap:anywhere]">{line.productName}</p>
                <p className="text-xs text-ink-muted">{line.sku} · Qty {line.quantity}{line.discountPaise > 0 ? ` · Disc ${formatINR(line.discountPaise)}` : ''}</p>
              </div>
            </div>
            <span className="shrink-0 font-semibold tabular-nums text-ink">{line.lineTotalPaise === null ? '—' : formatINR(line.lineTotalPaise)}</span>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-ink-muted">
            <tr>
              <th className="py-2 pr-3">Item</th>
              <th className="py-2 pr-3">Qty</th>
              <th className="py-2 pr-3 text-right">Discount</th>
              <th className="py-2 text-right">Line total</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => (
              <tr key={line.variantId} className="border-t border-line">
                <td className="py-2 pr-3">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-control border border-line bg-cream/60">
                      {line.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={line.imageUrl} alt={line.productName} className="h-full w-full object-cover" />
                      ) : (
                        <Package className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                      )}
                    </div>
                    <span>{line.productName} <span className="text-xs text-ink-muted">{line.sku}</span></span>
                  </div>
                </td>
                <td className="py-2 pr-3">{line.quantity}</td>
                <td className="py-2 pr-3 text-right">{formatINR(line.discountPaise)}</td>
                <td className="py-2 text-right">{line.lineTotalPaise === null ? '—' : formatINR(line.lineTotalPaise)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
