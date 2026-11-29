'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import type { CapacityRequestRecord } from '@/lib/services/addons-and-limits';
import { reviewCapacityRequestAction, type CapacityReviewState } from '@/app/admin/(portal)/support/actions';
import { formatINR } from '@/lib/money';
import { formatIST } from '@/lib/format-ist';

const INITIAL: CapacityReviewState = { ok: false };

function RequestRow({ req }: { req: CapacityRequestRecord }) {
  const [state, action, pending] = useActionState(reviewCapacityRequestAction, INITIAL);

  return (
    <li className="grid gap-3 rounded-card border border-line bg-card p-4 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="grid gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-ink">{req.storeName}</span>
            <span className="rounded-full bg-cream px-2.5 py-0.5 text-xs font-semibold text-burgundy">
              {req.requestType === 'feature' ? 'Feature' : 'Capacity'}: {req.targetKey}
              {req.requestedQuantity ? ` (+${req.requestedQuantity})` : ''}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                req.status === 'approved'
                  ? 'bg-emerald-50 text-emerald-700'
                  : req.status === 'rejected'
                    ? 'bg-danger/10 text-danger'
                    : 'bg-gold/20 text-burgundy'
              }`}
            >
              {req.status}
            </span>
          </div>
          <p className="text-sm text-ink">{req.reason}</p>
          {req.remarks ? <p className="text-xs text-ink-muted">Owner note: {req.remarks}</p> : null}
          <p className="text-xs text-ink-muted">Submitted {formatIST(req.createdAt)}</p>
        </div>

        <Link
          href={`/admin/stores/${req.storeId}`}
          className="text-xs font-semibold text-burgundy underline"
        >
          Manage store
        </Link>
      </div>

      {req.status === 'pending' ? (
        <form action={action} className="grid gap-3 rounded-control border border-line bg-cream/40 p-3 sm:grid-cols-[140px_1fr_auto_auto] sm:items-end">
          <input type="hidden" name="requestId" value={req.id} />
          <label className="grid gap-1 text-xs font-medium text-ink">
            <span>Price (₹, optional)</span>
            <input
              type="number"
              name="approvedPriceRupees"
              min="0"
              step="1"
              defaultValue="0"
              className="rounded-control border border-line bg-white px-2.5 py-1.5 text-sm"
            />
          </label>
          <label className="grid gap-1 text-xs font-medium text-ink">
            <span>Admin remarks</span>
            <input
              type="text"
              name="adminRemarks"
              placeholder="Approval/rejection note"
              className="rounded-control border border-line bg-white px-2.5 py-1.5 text-sm"
            />
          </label>
          <button
            type="submit"
            name="decision"
            value="approved"
            disabled={pending}
            className="min-h-[38px] rounded-control bg-burgundy px-3 py-1.5 text-xs font-semibold text-cream hover:bg-burgundy-deep disabled:opacity-50"
          >
            Approve &amp; Assign
          </button>
          <button
            type="submit"
            name="decision"
            value="rejected"
            disabled={pending}
            className="min-h-[38px] rounded-control border border-danger/40 bg-white px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger/10 disabled:opacity-50"
          >
            Reject
          </button>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
          {req.approvedPricePaise !== null ? <span>Approved price: {formatINR(req.approvedPricePaise)}</span> : null}
          {req.adminRemarks ? <span>Admin note: {req.adminRemarks}</span> : null}
        </div>
      )}

      {state.message ? (
        <p className={`text-xs font-medium ${state.ok ? 'text-emerald-700' : 'text-danger'}`}>{state.message}</p>
      ) : null}
    </li>
  );
}

export function CapacityRequestsPanel({ requests }: { requests: CapacityRequestRecord[] }) {
  if (requests.length === 0) return null;
  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  return (
    <section className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl text-burgundy">Store Capacity &amp; Feature Requests</h2>
          <p className="text-xs text-ink-muted">
            Approving a request automatically assigns the corresponding store add-on.
          </p>
        </div>
        {pendingCount > 0 ? (
          <span className="rounded-full bg-burgundy px-3 py-1 text-xs font-semibold text-cream">
            {pendingCount} pending
          </span>
        ) : null}
      </div>
      <ul className="grid gap-3">
        {requests.map((req) => (
          <RequestRow key={req.id} req={req} />
        ))}
      </ul>
    </section>
  );
}
