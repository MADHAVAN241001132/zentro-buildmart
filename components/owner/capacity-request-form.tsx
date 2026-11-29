'use client';

import { useActionState, useState } from 'react';
import { Send } from 'lucide-react';
import { submitCapacityRequestAction, type CapacityRequestState } from '@/app/owner/(portal)/usage/actions';
import { Button } from '@/components/ui/button';
import { FormMessage } from '@/components/ui/form-message';
import { PREMIUM_FEATURE_KEYS, RESOURCE_DEFINITIONS } from '@/lib/entitlements/rules';
import { PLAN_FEATURE_LABELS } from '@/app/admin/(portal)/subscriptions/forms';

const INIT: CapacityRequestState = { ok: false };

export function CapacityRequestForm({ defaultTarget }: { defaultTarget?: string }) {
  const [state, action, pending] = useActionState(submitCapacityRequestAction, INIT);
  const [requestType, setRequestType] = useState<'capacity' | 'feature'>('capacity');
  const capacityOptions = RESOURCE_DEFINITIONS.filter((d) => d.supportsAddon);

  return (
    <form id="request-capacity" action={action} className="grid gap-4 rounded-card border border-line bg-card p-5 shadow-rest">
      <div>
        <h2 className="font-display text-xl text-burgundy">Request Additional Capacity or Feature</h2>
        <p className="mt-0.5 text-xs text-ink-muted">
          Submit a request to ZENTRO Networks. Approved add-ons are activated by your platform administrator.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="grid gap-1 text-xs font-semibold text-ink">
          Request Type
          <select
            name="requestType"
            value={requestType}
            onChange={(e) => setRequestType(e.target.value === 'feature' ? 'feature' : 'capacity')}
            className="rounded-control border border-line bg-white px-3 py-2 text-sm text-ink"
          >
            <option value="capacity">Additional Resource Capacity</option>
            <option value="feature">Enable Optional Feature</option>
          </select>
        </label>

        <label className="grid gap-1 text-xs font-semibold text-ink">
          {requestType === 'capacity' ? 'Resource' : 'Feature'}
          <select
            name="targetKey"
            defaultValue={defaultTarget ?? (requestType === 'capacity' ? 'products' : 'online_payments')}
            className="rounded-control border border-line bg-white px-3 py-2 text-sm text-ink"
          >
            {requestType === 'capacity'
              ? capacityOptions.map((r) => (
                  <option key={r.key} value={r.key}>
                    {r.label} ({r.unit})
                  </option>
                ))
              : PREMIUM_FEATURE_KEYS.map((k) => (
                  <option key={k} value={k}>
                    {PLAN_FEATURE_LABELS[k] ?? k}
                  </option>
                ))}
          </select>
        </label>

        {requestType === 'capacity' ? (
          <label className="grid gap-1 text-xs font-semibold text-ink">
            Additional Quantity Requested
            <input
              name="requestedQuantity"
              type="number"
              min={1}
              defaultValue={100}
              required
              className="rounded-control border border-line bg-white px-3 py-2 text-sm text-ink"
            />
          </label>
        ) : null}

        <label className="grid gap-1 text-xs font-semibold text-ink sm:col-span-2">
          Reason
          <input
            name="reason"
            required
            placeholder="e.g. Expanding tile & sanitaryware catalogue for new showroom wing"
            className="rounded-control border border-line bg-white px-3 py-2 text-sm text-ink"
          />
        </label>

        <label className="grid gap-1 text-xs font-semibold text-ink">
          Additional Remarks (optional)
          <input
            name="remarks"
            placeholder="Preferred timeline or billing preference"
            className="rounded-control border border-line bg-white px-3 py-2 text-sm text-ink"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FormMessage ok={state.ok} message={state.message} />
        <Button type="submit" disabled={pending}>
          <Send className="mr-1.5 h-3.5 w-3.5" />
          {pending ? 'Submitting…' : 'Submit Capacity Request'}
        </Button>
      </div>
    </form>
  );
}
