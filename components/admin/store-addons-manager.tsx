'use client';

import { useActionState, useState } from 'react';
import { Plus, Power, Trash2 } from 'lucide-react';
import { createStoreAddonAction, removeStoreAddonAction, toggleStoreAddonAction, type StoreFormState } from '@/app/admin/(portal)/stores/actions';
import { Button } from '@/components/ui/button';
import { FormMessage } from '@/components/ui/form-message';
import { formatINR } from '@/lib/money';
import { PREMIUM_FEATURE_KEYS, RESOURCE_DEFINITIONS, type ActiveAddonRecord } from '@/lib/entitlements/rules';
import { PLAN_FEATURE_LABELS } from '@/app/admin/(portal)/subscriptions/forms';

const INIT: StoreFormState = { ok: false };

export function StoreAddonsManager({
  storeId,
  addons,
  todayIst,
}: {
  storeId: string;
  addons: ActiveAddonRecord[];
  todayIst: string;
}) {
  const [state, action, pending] = useActionState(createStoreAddonAction.bind(null, storeId), INIT);
  const [addonType, setAddonType] = useState<'capacity' | 'feature'>('capacity');
  const [paymentType, setPaymentType] = useState<'complimentary' | 'one_time' | 'monthly' | 'annual'>('one_time');
  const [showForm, setShowForm] = useState(false);

  const capacityResources = RESOURCE_DEFINITIONS.filter((r) => r.supportsAddon);

  return (
    <div className="grid gap-5 rounded-card border border-line bg-card p-5 shadow-rest">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gold">Store-Specific Add-ons</p>
          <h3 className="font-display text-xl text-burgundy">Capacity &amp; Feature Add-ons</h3>
          <p className="mt-0.5 text-xs text-ink-muted">
            Assign extra resource capacity or individual features without changing the store&apos;s base subscription plan.
          </p>
        </div>
        <Button type="button" variant="secondary" onClick={() => setShowForm((v) => !v)}>
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          {showForm ? 'Close Add-on Form' : 'Assign Add-on'}
        </Button>
      </div>

      {showForm ? (
        <form action={action} className="grid gap-4 rounded-control border border-gold/40 bg-cream/40 p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="grid gap-1 text-xs font-semibold text-ink">
              Add-on Name
              <input name="addonName" required placeholder="e.g. +300 Products Pack" className="rounded-control border border-line bg-white px-3 py-2 text-sm text-ink" />
            </label>

            <label className="grid gap-1 text-xs font-semibold text-ink">
              Add-on Type
              <select
                name="addonType"
                value={addonType}
                onChange={(e) => setAddonType(e.target.value === 'feature' ? 'feature' : 'capacity')}
                className="rounded-control border border-line bg-white px-3 py-2 text-sm text-ink"
              >
                <option value="capacity">Capacity Add-on (Increase Limit)</option>
                <option value="feature">Feature Add-on (Unlock Module)</option>
              </select>
            </label>

            <label className="grid gap-1 text-xs font-semibold text-ink">
              {addonType === 'capacity' ? 'Target Resource' : 'Target Feature'}
              <select name="targetKey" required className="rounded-control border border-line bg-white px-3 py-2 text-sm text-ink">
                {addonType === 'capacity'
                  ? capacityResources.map((r) => (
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

            {addonType === 'capacity' ? (
              <label className="grid gap-1 text-xs font-semibold text-ink">
                Additional Quantity
                <input name="quantity" type="number" min={1} required placeholder="e.g. 300" className="rounded-control border border-line bg-white px-3 py-2 text-sm text-ink" />
              </label>
            ) : null}

            <label className="grid gap-1 text-xs font-semibold text-ink">
              Payment Type
              <select
                name="paymentType"
                value={paymentType}
                onChange={(e) => setPaymentType(e.target.value as typeof paymentType)}
                className="rounded-control border border-line bg-white px-3 py-2 text-sm text-ink"
              >
                <option value="complimentary">Complimentary (Free)</option>
                <option value="one_time">One-time Payment</option>
                <option value="monthly">Monthly Recurring</option>
                <option value="annual">Yearly Recurring</option>
              </select>
            </label>

            <label className="grid gap-1 text-xs font-semibold text-ink">
              Price (₹)
              <input
                name="priceRupees"
                inputMode="decimal"
                defaultValue="0.00"
                disabled={paymentType === 'complimentary'}
                className="rounded-control border border-line bg-white px-3 py-2 text-sm text-ink disabled:bg-cream/50"
              />
            </label>

            <label className="grid gap-1 text-xs font-semibold text-ink">
              Activation Date
              <input type="date" name="activationDate" defaultValue={todayIst} className="rounded-control border border-line bg-white px-3 py-2 text-sm text-ink" />
            </label>

            <label className="grid gap-1 text-xs font-semibold text-ink">
              Expiry Date (optional)
              <input type="date" name="expiryDate" className="rounded-control border border-line bg-white px-3 py-2 text-sm text-ink" />
            </label>

            <label className="grid gap-1 text-xs font-semibold text-ink">
              Admin Remarks
              <input name="remarks" placeholder="Commercial or approval notes" className="rounded-control border border-line bg-white px-3 py-2 text-sm text-ink" />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-ink">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="autoRenew" className="rounded border-line text-burgundy" />
              Auto-renew on expiry
            </label>
            <input type="hidden" name="isActive" value="true" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <FormMessage ok={state.ok} message={state.message} />
            <Button type="submit" disabled={pending}>
              {pending ? 'Assigning…' : 'Save & Activate Add-on'}
            </Button>
          </div>
        </form>
      ) : null}

      {addons.length === 0 ? (
        <p className="text-sm text-ink-muted">No store-specific add-ons assigned yet.</p>
      ) : (
        <ul className="divide-y divide-line rounded-control border border-line bg-white">
          {addons.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-ink">{a.addonName}</span>
                  <span className="rounded-full bg-cream px-2 py-0.5 text-[11px] font-semibold uppercase text-burgundy">
                    {a.addonType}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${a.isActive ? 'bg-success/10 text-success' : 'bg-line/50 text-ink-muted'}`}>
                    {a.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-ink-muted">
                  Target: <strong className="text-ink">{a.targetKey}</strong>
                  {a.addonType === 'capacity' && a.quantity ? ` (+${a.quantity})` : ''} ·{' '}
                  {a.paymentType === 'complimentary' ? 'Complimentary' : `${formatINR(a.pricePaise)} (${a.paymentType.replace('_', '-')})`} ·{' '}
                  Active {a.activationDate}
                  {a.expiryDate ? ` → ${a.expiryDate}` : ' (No expiry)'}
                </p>
                {a.remarks ? <p className="mt-0.5 text-xs italic text-ink-muted">{a.remarks}</p> : null}
              </div>

              <div className="flex items-center gap-2">
                <form action={toggleStoreAddonAction}>
                  <input type="hidden" name="storeId" value={storeId} />
                  <input type="hidden" name="addonId" value={a.id} />
                  <input type="hidden" name="isActive" value={a.isActive ? 'false' : 'true'} />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-control border border-line px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-cream"
                  >
                    <Power className="h-3.5 w-3.5" />
                    {a.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                </form>
                <form action={removeStoreAddonAction}>
                  <input type="hidden" name="storeId" value={storeId} />
                  <input type="hidden" name="addonId" value={a.id} />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-control border border-danger/30 px-2.5 py-1.5 text-xs font-medium text-danger hover:bg-danger/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
