'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CheckCircle2, Loader2, Trash2, X } from 'lucide-react';
import { PasswordInput } from '@/components/ui/password-input';
import type {
  OwnerDeletionImpact,
  OwnerDeletionResult,
  OwnerDeletionScope,
} from '@/lib/services/permanent-deletion';

export function PermanentOwnerDeleteButton({
  profileId,
  ownerName,
}: {
  profileId: string;
  ownerName: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [impact, setImpact] = useState<OwnerDeletionImpact | null>(null);
  const [scope, setScope] = useState<OwnerDeletionScope>('owner_only');
  const [selectedStoreIds, setSelectedStoreIds] = useState<string[]>([]);
  const [transferToOwnerId, setTransferToOwnerId] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [confirmationText, setConfirmationText] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<OwnerDeletionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const openModal = async () => {
    setOpen(true);
    setLoading(true);
    setResult(null);
    setError(null);
    setAcknowledged(false);
    setConfirmationText('');
    setAdminPassword('');
    try {
      const res = await fetch(`/api/admin/owners/${profileId}/delete`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load owner impact.');
      const imp = data.impact as OwnerDeletionImpact;
      setImpact(imp);
      setSelectedStoreIds(imp.stores.map((s) => s.storeId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load owner impact.');
    } finally {
      setLoading(false);
    }
  };

  const expectedConfirm = impact?.email || impact?.fullName || ownerName;
  const activeStoresExist = (impact?.stores ?? []).some((s) => s.status === 'active');
  const needsTransfer = scope === 'owner_only' && activeStoresExist && !transferToOwnerId;
  const canSubmit =
    !submitting &&
    !loading &&
    impact !== null &&
    !impact.isPlatformAdmin &&
    !needsTransfer &&
    acknowledged &&
    confirmationText.trim() === expectedConfirm.trim() &&
    adminPassword.length > 0;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/owners/${profileId}/delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scope,
          selectedStoreIds,
          transferToOwnerId: transferToOwnerId || undefined,
          confirmationText,
          adminPassword,
        }),
      });
      const data = (await res.json()) as OwnerDeletionResult;
      setResult(data);
      if (!res.ok || !data.ok) setError(data.message || 'Deletion failed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Deletion failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="ml-3 text-xs font-semibold text-danger underline hover:text-danger/80"
      >
        Permanently Delete
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Permanent Owner Deletion"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 text-left backdrop-blur-xs"
        >
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-card border border-line bg-card p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
              <div className="flex items-center gap-2 text-danger">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <h3 className="font-display text-lg font-bold text-ink">
                  Permanently Delete Owner: {ownerName}
                </h3>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setOpen(false);
                  if (result?.ok) router.refresh();
                }}
                aria-label="Close"
                className="rounded p-1 text-ink-muted hover:bg-cream"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {loading ? (
              <div className="flex items-center gap-2 py-8 text-sm text-ink-muted">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading owner stores and dependencies...</span>
              </div>
            ) : result?.ok ? (
              <div className="mt-4 grid gap-4">
                <div className="rounded-control border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">
                  <div className="flex items-center gap-2 font-bold">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                    <span>{result.message}</span>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      router.refresh();
                    }}
                    className="rounded-control bg-burgundy px-4 py-2 text-xs font-semibold text-cream"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : impact ? (
              <div className="mt-4 grid gap-4 text-xs">
                <div className="rounded-control border border-line bg-cream/40 p-3">
                  <div><strong>Owner:</strong> {impact.fullName}</div>
                  <div><strong>Email:</strong> {impact.email ?? 'Unknown'}</div>
                  <div><strong>Associated Stores:</strong> {impact.stores.length}</div>
                </div>

                <div className="grid gap-2">
                  <label className="flex cursor-pointer items-start gap-2 rounded-control border border-line bg-white p-3">
                    <input
                      type="radio"
                      name="ownerDeletionScope"
                      checked={scope === 'owner_only'}
                      onChange={() => setScope('owner_only')}
                    />
                    <span>
                      <strong>Option A — Delete Owner Only:</strong> Remove owner profile and auth account while preserving stores (requires ownership transfer for active stores).
                    </span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-2 rounded-control border border-line bg-white p-3">
                    <input
                      type="radio"
                      name="ownerDeletionScope"
                      checked={scope === 'owner_and_stores'}
                      onChange={() => setScope('owner_and_stores')}
                    />
                    <span>
                      <strong>Option B — Delete Owner and Selected Stores:</strong> Permanently delete the checked stores below and then delete the owner account.
                    </span>
                  </label>
                </div>

                {scope === 'owner_only' && activeStoresExist ? (
                  <label className="grid gap-1 font-semibold text-ink">
                    <span>Transfer Active Store Ownership To:</span>
                    <select
                      value={transferToOwnerId}
                      onChange={(e) => setTransferToOwnerId(e.target.value)}
                      className="rounded-control border border-line bg-white px-3 py-2 text-xs"
                    >
                      <option value="">Select another valid owner...</option>
                      {impact.eligibleTransferOwners.map((o) => (
                        <option key={o.profileId} value={o.profileId}>
                          {o.fullName} ({o.profileId.slice(0, 8)})
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}

                {scope === 'owner_and_stores' && impact.stores.length > 0 ? (
                  <div className="grid gap-1.5 rounded-control border border-line bg-white p-3">
                    <p className="font-bold text-ink">Select Stores to Permanently Delete:</p>
                    {impact.stores.map((s) => (
                      <label key={s.storeId} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={selectedStoreIds.includes(s.storeId)}
                            onChange={(e) =>
                              setSelectedStoreIds((prev) =>
                                e.target.checked ? [...prev, s.storeId] : prev.filter((id) => id !== s.storeId),
                              )
                            }
                          />
                          <span className="font-semibold">{s.storeName}</span>
                          <span className="text-ink-muted">({s.status})</span>
                        </span>
                        <span className="text-ink-muted">
                          {s.productCount} products · {s.orderCount} orders · {s.invoiceCount} invoices
                        </span>
                      </label>
                    ))}
                  </div>
                ) : null}

                <label className="flex items-start gap-2 text-ink">
                  <input
                    type="checkbox"
                    checked={acknowledged}
                    onChange={(e) => setAcknowledged(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>I confirm permanent deletion of this owner account cannot be undone.</span>
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1 font-semibold text-ink">
                    <span>Type <code className="text-danger">{expectedConfirm}</code></span>
                    <input
                      type="text"
                      value={confirmationText}
                      onChange={(e) => setConfirmationText(e.target.value)}
                      className="rounded-control border border-line bg-white px-3 py-2 text-xs"
                    />
                  </label>
                  <label className="grid gap-1 font-semibold text-ink">
                    <span>Super Admin Password</span>
                    <PasswordInput
                      preventAutofill
                      name={`sa-owner-confirm-${profileId}`}
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      className="rounded-control border border-line bg-white px-3 py-2 text-xs"
                    />
                  </label>
                </div>

                {error ? (
                  <p className="rounded-control bg-danger/10 px-3 py-2 font-semibold text-danger">{error}</p>
                ) : null}

                <div className="flex justify-end gap-2 border-t border-line pt-3">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setOpen(false)}
                    className="rounded-control border border-line bg-white px-4 py-2 font-semibold text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!canSubmit}
                    onClick={handleSubmit}
                    className="inline-flex items-center gap-1.5 rounded-control bg-danger px-4 py-2 font-bold text-white disabled:opacity-40"
                  >
                    {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                    <span>{submitting ? 'Deleting...' : 'Permanently Delete'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <p className="py-6 text-xs text-danger">{error ?? 'Owner not found.'}</p>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
