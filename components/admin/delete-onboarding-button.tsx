'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2, AlertTriangle, X } from 'lucide-react';
import { deleteOnboardingDraftAction } from '@/app/admin/(portal)/onboarding/actions';

export function DeleteOnboardingButton({
  onboardingId,
  storeName,
}: {
  onboardingId: string;
  storeName: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleConfirm = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteOnboardingDraftAction(onboardingId);
      if (res.ok) {
        setOpen(false);
        router.refresh();
      } else {
        setError(res.message ?? 'Could not delete onboarding draft.');
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-control border border-danger/40 bg-danger/5 px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger/15 transition-colors"
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Delete Draft</span>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`delete-draft-title-${onboardingId}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-card border border-line bg-card p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 text-danger">
                <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <h2
                  id={`delete-draft-title-${onboardingId}`}
                  className="font-display text-lg font-semibold text-ink"
                >
                  Delete Incomplete Store Onboarding?
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={pending}
                aria-label="Close"
                className="rounded-control p-1 text-ink-muted hover:bg-cream"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              You are about to permanently delete the incomplete onboarding registration for{' '}
              <strong className="text-ink">{storeName}</strong>. Associated temporary information will also
              be removed where safe. This action cannot be undone.
            </p>

            {error ? (
              <p role="alert" className="mt-3 rounded-control border border-danger/30 bg-danger/10 px-3 py-2 text-xs font-medium text-danger">
                {error}
              </p>
            ) : null}

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={pending}
                className="min-h-[40px] rounded-control border border-line bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-cream disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={pending}
                className="min-h-[40px] rounded-control bg-danger px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                {pending ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
