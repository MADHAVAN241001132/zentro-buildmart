'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { RefreshCw } from 'lucide-react';

/** Ensures an isolated guest session cookie is created on first storefront visit. */
export function GuestSessionInitializer({ storeSlug, hasSession }: { storeSlug: string; hasSession: boolean }) {
  useEffect(() => {
    if (hasSession) return;
    void fetch(`/api/store/${storeSlug}/session`, { method: 'GET', credentials: 'same-origin' }).catch(() => {});
  }, [storeSlug, hasSession]);

  return null;
}

export function StartNewSessionButton({
  storeSlug,
  onAfterReset,
  variant = 'menu',
}: {
  storeSlug: string;
  onAfterReset?: () => void;
  variant?: 'menu' | 'pill';
}) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const handleReset = async () => {
    if (pending) return;
    setPending(true);
    try {
      const res = await fetch(`/api/store/${storeSlug}/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ action: 'reset' }),
      });
      if (res.ok) {
        try {
          for (const storage of [window.localStorage, window.sessionStorage]) {
            for (const key of Object.keys(storage)) {
              if (key.includes(storeSlug) || key.startsWith('zb_')) {
                storage.removeItem(key);
              }
            }
          }
        } catch {
          // Ignore storage access errors
        }
        setConfirmOpen(false);
        onAfterReset?.();
        router.push(`/store/${storeSlug}`);
        router.refresh();
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirmOpen(true)}
        className={
          variant === 'pill'
            ? 'inline-flex items-center gap-1.5 rounded-full border border-line bg-cream/70 px-3 py-1.5 text-xs font-semibold text-burgundy hover:border-burgundy/40'
            : 'flex min-h-[48px] w-full items-center gap-2.5 rounded-card border border-burgundy/30 bg-burgundy/5 px-3.5 py-3 text-left text-sm font-semibold text-burgundy hover:bg-burgundy/10'
        }
      >
        <RefreshCw className="h-4 w-4 shrink-0" aria-hidden />
        <span>Start New Shopping Session</span>
      </button>

      {confirmOpen && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Start New Shopping Session"
              className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-xs"
              onClick={(e) => {
                if (e.target === e.currentTarget && !pending) setConfirmOpen(false);
              }}
            >
              <div className="my-auto max-h-[90vh] w-full max-w-md overflow-y-auto rounded-card border border-line bg-card p-5 shadow-2xl sm:p-6">
                <h2 className="font-display text-lg font-bold text-burgundy sm:text-xl">Start New Shopping Session?</h2>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted sm:text-sm">
                  This will clear the current cart, wishlist, comparison list, and customer details on this device to start a fresh independent shopping session. Previously completed orders are safely preserved.
                </p>
                <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => setConfirmOpen(false)}
                    className="min-h-[40px] rounded-control border border-line bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-cream sm:text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={handleReset}
                    className="min-h-[40px] rounded-control bg-burgundy px-4 py-2 text-xs font-semibold text-cream hover:bg-burgundy-deep disabled:opacity-50 sm:text-sm"
                  >
                    {pending ? 'Starting...' : 'Confirm New Session'}
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
