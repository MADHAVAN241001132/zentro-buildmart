'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CheckCircle2, Loader2, ShieldAlert, Trash2, X } from 'lucide-react';
import { PasswordInput } from '@/components/ui/password-input';
import type {
  StoreDeletionImpact,
  StoreDeletionResult,
  StoreDeletionScope,
} from '@/lib/services/permanent-deletion';

export function PermanentStoreDeletePanel({
  storeId,
  storeName,
}: {
  storeId: string;
  storeName: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loadingImpact, setLoadingImpact] = useState(false);
  const [impact, setImpact] = useState<StoreDeletionImpact | null>(null);
  const [scope, setScope] = useState<StoreDeletionScope>('store_only');
  const [acknowledged, setAcknowledged] = useState(false);
  const [confirmationText, setConfirmationText] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<StoreDeletionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const openDialog = async () => {
    setOpen(true);
    setResult(null);
    setError(null);
    setAcknowledged(false);
    setConfirmationText('');
    setAdminPassword('');
    setLoadingImpact(true);
    try {
      const res = await fetch(`/api/admin/stores/${storeId}/delete`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load deletion impact.');
      setImpact(data.impact as StoreDeletionImpact);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load deletion impact.');
    } finally {
      setLoadingImpact(false);
    }
  };

  const canSubmit =
    !submitting &&
    !loadingImpact &&
    impact !== null &&
    impact.blockers.length === 0 &&
    acknowledged &&
    confirmationText.trim() === storeName.trim() &&
    adminPassword.length > 0;

  const handleDelete = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/stores/${storeId}/delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scope,
          confirmationText,
          adminPassword,
        }),
      });
      const data = (await res.json()) as StoreDeletionResult;
      setResult(data);
      if (!res.ok || !data.ok) {
        setError(data.message || 'Permanent deletion failed.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Deletion request failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="grid gap-3 rounded-card border-2 border-danger/40 bg-danger/5 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-danger">
            <ShieldAlert className="h-5 w-5" />
            <h2 className="font-display text-xl font-bold">Danger Zone — Permanent Store Deletion</h2>
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            Permanently remove <strong>{storeName}</strong>, its operational records, storage assets, QR codes, and optionally its exclusive owner account. This action cannot be undone.
          </p>
        </div>
        <button
          type="button"
          onClick={openDialog}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-control bg-danger px-4 py-2 text-xs font-bold text-white hover:brightness-110"
        >
          <Trash2 className="h-4 w-4" />
          <span>Permanently Delete Store</span>
        </button>
      </div>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Permanent Store Deletion Confirmation"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-xs"
        >
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-card border border-line bg-card p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
              <div className="flex items-center gap-2 text-danger">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <h3 className="font-display text-lg font-bold text-ink">
                  Permanently Delete Store: {storeName}
                </h3>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setOpen(false);
                  if (result?.ok) router.push('/admin/stores');
                }}
                aria-label="Close"
                className="rounded p-1 text-ink-muted hover:bg-cream"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {loadingImpact ? (
              <div className="flex items-center gap-2 py-8 text-sm text-ink-muted">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Inspecting store dependencies, financial obligations, and storage usage...</span>
              </div>
            ) : result?.ok ? (
              <div className="mt-4 grid gap-4">
                <div className="rounded-control border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">
                  <div className="flex items-center gap-2 font-bold">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                    <span>{result.message}</span>
                  </div>
                  {result.summary ? (
                    <ul className="mt-2 grid gap-1 text-xs">
                      <li>Removed products: {result.summary.removedProducts} · Categories: {result.summary.removedCategories}</li>
                      <li>Removed database records: {result.summary.removedDatabaseRecords}</li>
                      <li>Removed storage files: {result.summary.removedStorageFiles}</li>
                      <li>Removed memberships: {result.summary.removedMemberships}</li>
                      <li>Deleted owner auth accounts: {result.summary.deletedOwners.length > 0 ? result.summary.deletedOwners.join(', ') : 'None (retained)'}</li>
                      <li>Legally retained archive records: {result.summary.retainedLegalRecords}</li>
                    </ul>
                  ) : null}
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      router.push('/admin/stores');
                      router.refresh();
                    }}
                    className="rounded-control bg-burgundy px-4 py-2 text-xs font-semibold text-cream"
                  >
                    Return to Manage Stores
                  </button>
                </div>
              </div>
            ) : impact ? (
              <div className="mt-4 grid gap-4 text-sm">
                <div className="rounded-control border border-danger/30 bg-danger/10 p-3 text-xs font-medium text-danger">
                  Permanent deletion cannot be undone. The selected store, associated operational data and eligible user accounts will be permanently removed.
                </div>

                {/* Impact Summary Grid */}
                <div className="grid gap-2 rounded-control border border-line bg-cream/40 p-3 text-xs sm:grid-cols-2">
                  <div><strong>Store ID:</strong> {impact.storeId}</div>
                  <div><strong>Status:</strong> {impact.storeStatus}</div>
                  <div><strong>Subscription:</strong> {impact.subscription ? `${impact.subscription.planName} (${impact.subscription.status})` : 'None'}</div>
                  <div><strong>Owners / Staff:</strong> {impact.owners.map((o) => `${o.fullName}${o.email ? ` (${o.email})` : ''}`).join(', ') || 'None'}</div>
                  <div><strong>Products / Categories:</strong> {impact.counts.products} / {impact.counts.categories}</div>
                  <div><strong>Customers / Orders:</strong> {impact.counts.customers} / {impact.counts.orders}</div>
                  <div><strong>Invoices (Legal Archive):</strong> {impact.legalRetentionCount}</div>
                  <div><strong>Storage Files:</strong> {impact.counts.storageFiles} ({(impact.counts.storageBytes / 1024).toFixed(1)} KB)</div>
                </div>

                {impact.sharedOwnerWarning ? (
                  <div className="rounded-control border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                    <strong>Shared Owner Warning:</strong> {impact.sharedOwnerWarning}
                  </div>
                ) : null}

                {impact.blockers.length > 0 ? (
                  <div className="rounded-control border border-danger/40 bg-danger/10 p-3 text-xs text-danger">
                    <p className="font-bold">Deletion Blocked — Unresolved Financial Obligations:</p>
                    <ul className="mt-1 list-disc pl-4">
                      {impact.blockers.map((b) => (
                        <li key={b.code}>{b.message} ({b.count})</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {/* Scope selection */}
                <div className="grid gap-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">Deletion Scope</p>
                  <label className="flex cursor-pointer items-start gap-2 rounded-control border border-line bg-white p-3 text-xs">
                    <input
                      type="radio"
                      name="storeDeletionScope"
                      checked={scope === 'store_only'}
                      onChange={() => setScope('store_only')}
                    />
                    <span>
                      <strong>Option A — Delete Store Only:</strong> Permanently delete this store and its operational data, while retaining the Owner&apos;s authentication account and any other stores they manage.
                    </span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-2 rounded-control border border-line bg-white p-3 text-xs">
                    <input
                      type="radio"
                      name="storeDeletionScope"
                      checked={scope === 'store_and_owner'}
                      onChange={() => setScope('store_and_owner')}
                    />
                    <span>
                      <strong>Option B — Delete Store and Associated Owner:</strong> Permanently delete this store, its operational data, and exclusively associated Owner/Staff Supabase Auth accounts (shared owners are preserved).
                    </span>
                  </label>
                </div>

                {/* Confirmation inputs */}
                <label className="flex items-start gap-2 text-xs text-ink">
                  <input
                    type="checkbox"
                    checked={acknowledged}
                    onChange={(e) => setAcknowledged(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>I have reviewed the affected records and understand that this permanent deletion cannot be undone.</span>
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1 text-xs font-semibold text-ink">
                    <span>Type exact store name: <code className="text-danger">{storeName}</code></span>
                    <input
                      type="text"
                      value={confirmationText}
                      onChange={(e) => setConfirmationText(e.target.value)}
                      placeholder={storeName}
                      className="rounded-control border border-line bg-white px-3 py-2 text-xs"
                    />
                  </label>
                  <label className="grid gap-1 text-xs font-semibold text-ink">
                    <span>Super Admin Password (Reauthentication)</span>
                    <PasswordInput
                      preventAutofill
                      name={`sa-confirm-${storeId}`}
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Enter your Super Admin password"
                      className="rounded-control border border-line bg-white px-3 py-2 text-xs"
                    />
                  </label>
                </div>

                {result?.stages && result.stages.length > 0 ? (
                  <ul className="grid gap-1 rounded-control border border-line bg-cream/30 p-3 text-xs">
                    {result.stages.map((st, idx) => (
                      <li key={idx} className="flex items-center justify-between gap-2">
                        <span>{st.stage}</span>
                        <span className={st.status === 'failed' ? 'font-bold text-danger' : 'text-emerald-700'}>
                          {st.status}{st.detail ? ` — ${st.detail}` : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {error ? (
                  <p className="rounded-control bg-danger/10 px-3 py-2 text-xs font-semibold text-danger">{error}</p>
                ) : null}

                <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-3">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setOpen(false)}
                    className="rounded-control border border-line bg-white px-4 py-2 text-xs font-semibold text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!canSubmit}
                    onClick={handleDelete}
                    className="inline-flex items-center gap-1.5 rounded-control bg-danger px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
                  >
                    {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                    <span>{submitting ? 'Deleting Permanently...' : 'Permanently Delete'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <p className="py-6 text-xs text-danger">{error ?? 'Unable to load store details.'}</p>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
