import Link from 'next/link';
import { Store } from 'lucide-react';

export default function StoreNotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-cream px-4 py-16 text-center text-ink">
      <div className="w-full max-w-md rounded-card border border-line bg-card p-8 shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-burgundy/10 text-burgundy">
          <Store className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-burgundy">
          This store is no longer available.
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          The showroom, product, or QR destination you requested has been deactivated or permanently removed.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            href="/"
            className="inline-flex min-h-[42px] items-center justify-center rounded-control bg-burgundy px-5 py-2 text-sm font-semibold text-cream hover:bg-burgundy-deep"
          >
            Return to ZENTRO BuildMart
          </Link>
        </div>
        <p className="mt-6 text-[11px] font-medium text-ink-muted">Powered by ZENTRO Networks</p>
      </div>
    </div>
  );
}
