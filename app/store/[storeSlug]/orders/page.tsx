import Link from 'next/link';
import { notFound } from 'next/navigation';
import { StatusBadge } from '@/components/ui/status-badge';
import { buttonClass } from '@/components/ui/button';
import { ManualOrderTrackForm } from '@/components/guest/manual-order-track-form';
import { formatINR } from '@/lib/money';
import { listGuestOrders } from '@/lib/services/checkout';
import { readGuestSession } from '@/lib/services/guest';
import { getStoreBySlug } from '@/lib/services/storefront';

export const dynamic = 'force-dynamic';

export default async function GuestOrdersPage({
  params,
}: {
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const store = await getStoreBySlug(storeSlug);
  if (!store) notFound();
  const session = await readGuestSession(store.id, storeSlug);
  const orders = session ? await listGuestOrders(store.id, session.id) : [];

  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <header className="grid gap-1">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
          {orders.length > 0 ? 'My Orders' : 'Track Order'}
        </p>
        <h1 className="font-display text-3xl text-burgundy">
          {orders.length > 0 ? 'Order Tracking & History' : 'Track Your Order'}
        </h1>
        <p className="text-sm text-ink-muted">
          {orders.length > 0
            ? `Orders placed in your current shopping session at ${store.name}.`
            : `Track an order placed at ${store.name} using your Order ID and checkout mobile number.`}
        </p>
      </header>

      {orders.length > 0 ? (
        <ul className="grid gap-3">
          {orders.map((o) => (
            <li
              key={o.orderNumber}
              className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-card p-4 shadow-xs"
            >
              <div className="grid gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-lg font-semibold text-burgundy">{o.orderNumber}</span>
                  <StatusBadge status={o.orderStatus} />
                  <StatusBadge status={o.paymentStatus} />
                </div>
                <p className="text-xs text-ink-muted">
                  Placed {new Date(o.createdAt).toLocaleString('en-IN')} · Total {formatINR(o.totalPaise)}
                </p>
              </div>
              <Link
                href={`/store/${storeSlug}/orders/${o.orderNumber}`}
                className={buttonClass(o.isOngoing ? 'primary' : 'secondary')}
              >
                {o.isOngoing ? 'View Order Status' : 'View Receipt & Details'}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}

      <ManualOrderTrackForm storeSlug={storeSlug} />
    </div>
  );
}
