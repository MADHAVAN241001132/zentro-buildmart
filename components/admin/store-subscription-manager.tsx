'use client';

import { useActionState, useMemo, useState } from 'react';
import { ArrowRight, AlertTriangle, CheckCircle2, MinusCircle, PlusCircle, RefreshCw } from 'lucide-react';
import { changeStorePlanAction, type StoreFormState } from '@/app/admin/(portal)/stores/actions';
import { Button } from '@/components/ui/button';
import { FormMessage } from '@/components/ui/form-message';
import { formatINR } from '@/lib/money';
import { PREMIUM_FEATURE_KEYS } from '@/lib/entitlements/rules';
import type { ActiveAddonRecord } from '@/lib/entitlements/rules';
import type { SubscriptionHistoryEntry } from '@/lib/services/addons-and-limits';

export interface PlanCandidate {
  id: string;
  code: string;
  name: string;
  monthlyPricePaise: number;
  yearlyPricePaise: number;
  maxProducts: number | null;
  productsUnlimited: boolean;
  maxUsers: number | null;
  usersUnlimited: boolean;
  features: Record<string, unknown>;
}

interface Props {
  storeId: string;
  currentPlan: {
    id: string;
    name: string;
    code: string;
    billingCycle: 'monthly' | 'annual';
    pricePaise: number;
    periodStart: string;
    periodEnd: string;
    status: string;
    maxProducts: number | null;
    productsUnlimited: boolean;
    maxUsers: number | null;
    usersUnlimited: boolean;
    features: Record<string, unknown>;
  } | null;
  plans: PlanCandidate[];
  usage: { products: number; staff: number; storageMb: number };
  activeAddons: ActiveAddonRecord[];
  history: SubscriptionHistoryEntry[];
  todayIst: string;
}

const INIT: StoreFormState = { ok: false };

export function StoreSubscriptionManager({ storeId, currentPlan, plans, usage, activeAddons, history, todayIst }: Props) {
  const [state, action, pending] = useActionState(changeStorePlanAction.bind(null, storeId), INIT);
  const [selectedPlanId, setSelectedPlanId] = useState(currentPlan?.id ?? plans[0]?.id ?? '');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>(currentPlan?.billingCycle ?? 'monthly');
  const [showCompare, setShowCompare] = useState(false);

  const targetPlan = useMemo(() => plans.find((p) => p.id === selectedPlanId) ?? null, [plans, selectedPlanId]);

  const diff = useMemo(() => {
    if (!targetPlan) return null;
    const oldFeatures = currentPlan?.features ?? {};
    const newFeatures = targetPlan.features ?? {};
    const added: string[] = [];
    const removed: string[] = [];
    for (const k of PREMIUM_FEATURE_KEYS) {
      const wasOn = currentPlan ? oldFeatures[k] !== false : false;
      const nowOn = newFeatures[k] !== false;
      if (!wasOn && nowOn) added.push(k.replace(/_/g, ' '));
      if (wasOn && !nowOn) removed.push(k.replace(/_/g, ' '));
    }
    const newPrice = billingCycle === 'annual' ? targetPlan.yearlyPricePaise : targetPlan.monthlyPricePaise;
    const productAddonQty = activeAddons
      .filter((a) => a.addonType === 'capacity' && a.targetKey === 'products')
      .reduce((s, a) => s + (a.quantity ?? 0), 0);
    const effectiveNewProducts = targetPlan.productsUnlimited ? null : (targetPlan.maxProducts ?? 0) + productAddonQty;
    const overProducts = effectiveNewProducts !== null && usage.products > effectiveNewProducts;
    return { added, removed, newPrice, effectiveNewProducts, overProducts };
  }, [targetPlan, currentPlan, billingCycle, activeAddons, usage.products]);

  return (
    <div className="grid gap-5 rounded-card border border-line bg-card p-5 shadow-rest">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gold">Subscription Management</p>
          <h3 className="font-display text-xl text-burgundy">
            {currentPlan ? `${currentPlan.name} (${currentPlan.billingCycle === 'annual' ? 'Yearly' : 'Monthly'})` : 'No active subscription'}
          </h3>
          {currentPlan ? (
            <p className="mt-1 text-xs text-ink-muted">
              Status: <span className="font-semibold capitalize text-ink">{currentPlan.status}</span> · Period:{' '}
              {currentPlan.periodStart} → {currentPlan.periodEnd} · Agreed price: {formatINR(currentPlan.pricePaise)}
            </p>
          ) : null}
        </div>
        <Button type="button" variant="secondary" onClick={() => setShowCompare((v) => !v)}>
          <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
          {showCompare ? 'Close Change Plan' : 'Change Plan / Cycle'}
        </Button>
      </div>

      {showCompare ? (
        <form action={action} className="grid gap-4 rounded-control border border-gold/40 bg-cream/40 p-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="grid gap-1 text-xs font-semibold text-ink">
              Target Plan
              <select
                name="newPlanId"
                value={selectedPlanId}
                onChange={(e) => setSelectedPlanId(e.target.value)}
                className="rounded-control border border-line bg-white px-3 py-2 text-sm text-ink"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </select>
            </label>

            <div className="grid gap-1 text-xs font-semibold text-ink">
              <span>Billing Cycle</span>
              <div className="grid grid-cols-2 rounded-control border border-line bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`rounded-control px-2 py-1.5 text-xs font-semibold transition ${billingCycle === 'monthly' ? 'bg-burgundy text-cream' : 'text-ink-muted'}`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('annual')}
                  className={`rounded-control px-2 py-1.5 text-xs font-semibold transition ${billingCycle === 'annual' ? 'bg-burgundy text-cream' : 'text-ink-muted'}`}
                >
                  Yearly
                </button>
              </div>
              <input type="hidden" name="billingCycle" value={billingCycle} />
            </div>

            <label className="grid gap-1 text-xs font-semibold text-ink">
              Effective Date
              <input
                type="date"
                name="effectiveDate"
                defaultValue={todayIst}
                className="rounded-control border border-line bg-white px-3 py-2 text-sm text-ink"
              />
            </label>

            <label className="grid gap-1 text-xs font-semibold text-ink">
              Agreed Price Override (₹, optional)
              <input
                name="agreedPriceRupees"
                inputMode="decimal"
                placeholder={diff ? (diff.newPrice / 100).toFixed(2) : ''}
                className="rounded-control border border-line bg-white px-3 py-2 text-sm text-ink"
              />
            </label>
          </div>

          {/* Pre-confirmation Impact Review */}
          {targetPlan && diff ? (
            <div className="grid gap-3 rounded-control border border-line bg-white p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
                <span className="font-semibold text-burgundy">Impact Review Before Confirmation</span>
                <span className="text-ink-muted">
                  Active Add-ons Preserved: <strong className="text-ink">{activeAddons.length}</strong>
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <p className="text-ink-muted">Plan &amp; Cycle</p>
                  <p className="mt-0.5 flex items-center gap-1.5 font-semibold text-ink">
                    <span>{currentPlan ? `${currentPlan.name} (${currentPlan.billingCycle})` : 'None'}</span>
                    <ArrowRight className="h-3 w-3 text-gold" />
                    <span className="text-burgundy">{targetPlan.name} ({billingCycle})</span>
                  </p>
                </div>
                <div>
                  <p className="text-ink-muted">Price Change</p>
                  <p className="mt-0.5 font-semibold text-ink">
                    {currentPlan ? formatINR(currentPlan.pricePaise) : '₹0'} → {formatINR(diff.newPrice)}
                  </p>
                </div>
                <div>
                  <p className="text-ink-muted">Products Limit (incl. add-ons)</p>
                  <p className="mt-0.5 font-semibold text-ink">
                    Used: {usage.products} · New Limit: {diff.effectiveNewProducts === null ? 'Unlimited' : diff.effectiveNewProducts}
                  </p>
                </div>
              </div>

              {diff.overProducts ? (
                <div className="flex items-start gap-2 rounded-control border border-warning/40 bg-warning/10 p-2.5 text-warning">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Over-limit notice: This store currently has {usage.products} active products, exceeding the new effective limit ({diff.effectiveNewProducts}).
                    Existing products will NOT be deleted, but new product creation will be restricted until usage is reduced or a capacity add-on is assigned.
                  </span>
                </div>
              ) : null}

              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <p className="flex items-center gap-1 font-semibold text-success">
                    <PlusCircle className="h-3.5 w-3.5" /> Features Added ({diff.added.length})
                  </p>
                  <p className="mt-1 text-ink-muted">{diff.added.length ? diff.added.join(', ') : 'None'}</p>
                </div>
                <div>
                  <p className="flex items-center gap-1 font-semibold text-danger">
                    <MinusCircle className="h-3.5 w-3.5" /> Features Removed ({diff.removed.length})
                  </p>
                  <p className="mt-1 text-ink-muted">{diff.removed.length ? diff.removed.join(', ') : 'None'}</p>
                </div>
              </div>

              <label className="grid gap-1 font-semibold text-ink">
                Admin Billing / Adjustment Notes
                <input
                  name="notes"
                  placeholder="e.g. Upgraded at merchant request; commercial adjustment settled via bank transfer"
                  className="rounded-control border border-line bg-cream/30 px-3 py-2 text-xs font-normal text-ink"
                />
              </label>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <FormMessage ok={state.ok} message={state.message} />
            <Button type="submit" disabled={pending}>
              <CheckCircle2 className="mr-1.5 h-4 w-4" />
              {pending ? 'Applying Plan Change…' : 'Confirm Plan Change'}
            </Button>
          </div>
        </form>
      ) : null}

      {history.length > 0 ? (
        <div className="grid gap-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Subscription Change History</h4>
          <ul className="divide-y divide-line rounded-control border border-line bg-white text-xs">
            {history.slice(0, 8).map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                <span className="font-semibold capitalize text-ink">{h.action.replace(/_/g, ' ')}</span>
                <span className="text-ink-muted">
                  Effective {h.effectiveDate} · {h.newBillingCycle ?? 'monthly'} · {h.newPricePaise != null ? formatINR(h.newPricePaise) : '—'}
                </span>
                {h.notes ? <span className="w-full text-ink-muted">{h.notes}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
