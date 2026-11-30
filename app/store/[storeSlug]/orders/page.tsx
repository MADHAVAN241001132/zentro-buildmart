import Link from 'next/link';
import { notFound } from 'next/navigation';
import { StatusBadge } from '@/components/ui/status-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { buttonClass } from '@/components/ui/button';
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
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">My Orders</p>
        <h1 className="font-display text-3xl text-burgundy">Order Tracking &amp; History</h1>
        <p className="text-sm text-ink-muted">
          Orders placed in your current shopping session at {store.name}.
        </p>
      </header>

      {orders.length === 0 ? (
        <EmptyState
          title="No orders in this session yet"
          body="Once you place an order, you can track its live status and download receipts here."
          action={
            <Link href={`/store/${storeSlug}`} className={buttonClass('primary')}>
              Browse Catalogue
            </Link>
          }
        />
      ) : (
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
      )}
    </div>
  );
}
