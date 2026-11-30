'use client';

import { useActionState } from 'react';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { formatINR } from '@/lib/money';
import { trackOrderByLookupAction, type TrackOrderLookupState } from '@/app/store/[storeSlug]/orders/actions';

const INITIAL: TrackOrderLookupState = { ok: false };

export function ManualOrderTrackForm({ storeSlug }: { storeSlug: string }) {
  const [state, action, pending] = useActionState(trackOrderByLookupAction, INITIAL);

  return (
    <section className="grid gap-4 rounded-card border border-line bg-card p-5 shadow-xs">
      <div className="grid gap-1">
        <h2 className="font-display text-xl text-burgundy">Track Order by Order ID</h2>
        <p className="text-xs text-ink-muted">
          Tracking from another device or after clearing your session? Enter your Order ID and the mobile number used at checkout.
        </p>
      </div>

      <form action={action} className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:flex md:flex-wrap md:items-end">
        <input type="hidden" name="storeSlug" value={storeSlug} />
        <label className="grid min-w-0 gap-1 text-xs text-ink-muted md:flex-1">
          Order ID
          <input
            name="orderNumber"
            required
            placeholder="e.g. ORD-2026-0001"
            className="w-full min-w-0 rounded-control border border-line bg-cream px-3 py-2 text-sm uppercase text-ink"
          />
        </label>
        <label className="grid min-w-0 gap-1 text-xs text-ink-muted md:flex-1">
          Checkout Mobile Number
          <input
            name="mobile"
            type="tel"
            inputMode="tel"
            required
            placeholder="10-digit mobile number"
            className="w-full min-w-0 rounded-control border border-line bg-cream px-3 py-2 text-sm text-ink"
          />
        </label>
        <Button type="submit" disabled={pending} className="w-full sm:col-span-2 md:w-auto">
          <Search className="h-4 w-4" aria-hidden />
          <span>{pending ? 'Checking…' : 'Track Order'}</span>
        </Button>
      </form>

      {state.message ? (
        <p role="alert" className="rounded-control border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">
          {state.message}
        </p>
      ) : null}

      {state.ok && state.order ? (
        <div className="grid gap-3 rounded-control border border-gold/50 bg-cream/60 p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-display text-lg font-semibold text-burgundy">{state.order.orderNumber}</p>
              <p className="text-xs text-ink-muted">
                Placed {new Date(state.order.createdAt).toLocaleString('en-IN')} · {state.order.method.toUpperCase()}
              </p>
            </div>
            <span className="font-semibold tabular-nums text-ink">{formatINR(state.order.totalPaise)}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={state.order.orderStatus} />
            <StatusBadge status={state.order.paymentStatus} />
          </div>
          {state.order.items.length > 0 ? (
            <ul className="grid gap-1.5 border-t border-line pt-2.5 text-xs">
              {state.order.items.map((item, idx) => (
                <li key={idx} className="flex items-center justify-between gap-2">
                  <span className="min-w-0 text-ink">
                    {item.productName} <span className="text-ink-muted">({item.variantLabel}) × {item.quantity}</span>
                  </span>
                  <span className="shrink-0 font-medium tabular-nums text-ink">{formatINR(item.lineTotalPaise)}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
