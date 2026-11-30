'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PackageCheck, ArrowRight } from 'lucide-react';
import type { GuestOrderSummary } from '@/lib/services/checkout';
import { StatusBadge } from '@/components/ui/status-badge';

export function ActiveOrderTrackingBar({
  storeSlug,
  ongoingOrders,
}: {
  storeSlug: string;
  ongoingOrders: GuestOrderSummary[];
}) {
  const pathname = usePathname();
  if (!ongoingOrders || ongoingOrders.length === 0) return null;

  // Hide the banner when already viewing the only ongoing order's detail page
  if (
    ongoingOrders.length === 1 &&
    pathname === `/store/${storeSlug}/orders/${ongoingOrders[0]!.orderNumber}`
  ) {
    return null;
  }

  if (ongoingOrders.length === 1) {
    const o = ongoingOrders[0]!;
    return (
      <div
        role="region"
        aria-label="Ongoing order tracking"
        className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-card border border-burgundy/30 bg-card px-4 py-3 shadow-xs"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <PackageCheck className="h-5 w-5 shrink-0 text-burgundy" aria-hidden />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-ink">Order {o.orderNumber}</span>
              <StatusBadge status={o.orderStatus} />
              <StatusBadge status={o.paymentStatus} />
            </div>
            <p className="text-xs text-ink-muted">Your order is in progress. Track live updates anytime.</p>
          </div>
        </div>
        <Link
          href={`/store/${storeSlug}/orders/${o.orderNumber}`}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-control bg-burgundy px-3.5 py-1.5 text-xs font-semibold text-cream hover:bg-burgundy-deep"
        >
          <span>View Order Status</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Ongoing orders tracking"
      className="mb-4 grid gap-2.5 rounded-card border border-burgundy/30 bg-card px-4 py-3 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <PackageCheck className="h-5 w-5 shrink-0 text-burgundy" aria-hidden />
          <span className="text-sm font-semibold text-ink">
            {ongoingOrders.length} Ongoing Orders
          </span>
        </div>
        <Link
          href={`/store/${storeSlug}/orders`}
          className="text-xs font-semibold text-burgundy underline"
        >
          Track All Orders
        </Link>
      </div>
      <div className="flex flex-wrap gap-2">
        {ongoingOrders.map((o) => (
          <Link
            key={o.orderNumber}
            href={`/store/${storeSlug}/orders/${o.orderNumber}`}
            className="inline-flex items-center gap-2 rounded-control border border-line bg-cream/60 px-3 py-1.5 text-xs font-semibold text-ink hover:border-burgundy"
          >
            <span>{o.orderNumber}</span>
            <StatusBadge status={o.orderStatus} />
          </Link>
        ))}
      </div>
    </div>
  );
}
