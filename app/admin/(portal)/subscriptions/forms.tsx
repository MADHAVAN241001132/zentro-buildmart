'use client';

import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { FormMessage } from '@/components/ui/form-message';
import { CheckField, SelectField, TextField } from '@/components/owner/field';
import { ESSENTIAL_CORE_FEATURES, PREMIUM_FEATURE_KEYS, RESOURCE_DEFINITIONS, type ResourceLimitKey } from '@/lib/entitlements/rules';
import type { PlanExtendedConfig } from '@/lib/services/addons-and-limits';
import { Lock } from 'lucide-react';
import { assignSubscriptionAction, createPlanAction, grantAllowanceAction, renewSubscriptionAction, updatePlanAction, type SubscriptionState } from './actions';

const INITIAL = { ok: false } as SubscriptionState;

export const PLAN_FEATURE_LABELS: Record<(typeof PREMIUM_FEATURE_KEYS)[number], string> = {
  online_payments: 'Online payments',
  pos_billing: 'POS billing',
  quotations: 'Quotations & requests',
  credit_ledger: 'Credit ledger',
  delivery: 'Delivery management',
  coupons: 'Coupons & promos',
  tile_batches: 'Tile batches',
  purchase_orders: 'Purchase orders',
  suppliers: 'Supplier management',
  inventory_management: 'Inventory management',
  orders: 'Orders & checkout',
  refund_requests: 'Guest refund requests',
  room_visualiser: 'Room visualiser',
  qr_scan_analytics: 'QR scan analytics',
  house_project_planner: 'House project planner',
  tile_calculator: 'Tile calculator',
  product_compare: 'Product compare',
  tamil_language: 'Tamil language',
  wishlist: 'Guest wishlist',
  bulk_imports: 'Bulk imports',
  reports: 'Reports and analytics',
  pdf_exports: 'PDF exports & catalogues',
};

function fmtPaiseToInput(paise: number | null | undefined): string {
  return typeof paise === 'number' ? (paise / 100).toFixed(2) : '';
}

/** Shared plan fields for create and edit, organized into 6 commercial & resource sections. */
function PlanFields({ values, errors, codeEditable }: {
  values?: {
    code?: string;
    name?: string;
    description?: string | null;
    priceRupees?: string;
    maxProducts?: number | null;
    productsUnlimited?: boolean;
    maxUsers?: number | null;
    usersUnlimited?: boolean;
    isActive?: boolean;
    billingInterval?: string;
    features?: Record<string, unknown>;
    extended?: PlanExtendedConfig;
  };
  errors: Record<string, string>;
  codeEditable: boolean;
}) {
  const features = values?.features ?? {};
  const ext = values?.extended;
  const businessDefs = RESOURCE_DEFINITIONS.filter((d) => d.category === 'business' && d.key !== 'products' && d.key !== 'staff_accounts');
  const storageDefs = RESOURCE_DEFINITIONS.filter((d) => d.category === 'storage');
  const serviceDefs = RESOURCE_DEFINITIONS.filter((d) => d.category === 'third_party');

  const getLimitDefault = (key: ResourceLimitKey): string => {
    const v = ext?.resourceLimits[key] ?? ext?.serviceLimits[key];
    return typeof v === 'number' ? String(v) : '';
  };

  return (
    <div className="md:col-span-3 grid gap-6">
      {/* 1. Pricing Configuration */}
      <section className="grid gap-3 rounded-control border border-line bg-cream/30 p-4 md:grid-cols-3">
        <h3 className="md:col-span-3 text-sm font-semibold uppercase tracking-wider text-burgundy">1. Pricing Configuration</h3>
        <TextField name="code" label="Code" defaultValue={values?.code} disabled={!codeEditable} error={errors.code} hint={codeEditable ? 'Lowercase, e.g. starter' : 'Code cannot be changed'} />
        <TextField name="name" label="Plan Name" defaultValue={values?.name} error={errors.name} />
        <SelectField name="billingInterval" label="Default Billing Interval" defaultValue={values?.billingInterval ?? 'monthly'} error={errors.billingInterval}>
          <option value="monthly">Monthly</option>
          <option value="annual">Annual</option>
        </SelectField>
        <TextField name="priceRupees" label="Primary Price (₹)" inputMode="decimal" defaultValue={values?.priceRupees} error={errors.priceRupees} hint="Stored base plan price" />
        <TextField name="monthlyPriceRupees" label="Monthly Price (₹)" inputMode="decimal" defaultValue={fmtPaiseToInput(ext?.monthlyPricePaise)} hint="Shown when Monthly is selected" />
        <TextField name="yearlyPriceRupees" label="Yearly Price (₹)" inputMode="decimal" defaultValue={fmtPaiseToInput(ext?.yearlyPricePaise)} hint="Shown when Yearly is selected" />
        <TextField name="onboardingFeeRupees" label="One-time Onboarding Fee (₹)" inputMode="decimal" defaultValue={fmtPaiseToInput(ext?.onboardingFeePaise)} hint="Reference: ₹60,000" />
        <TextField name="amcRupees" label="Annual Maintenance Cost (₹)" inputMode="decimal" defaultValue={fmtPaiseToInput(ext?.amcPaise)} hint="Optional AMC reference" />
        <TextField name="fullPurchaseRupees" label="One-time Full Website Purchase (₹)" inputMode="decimal" defaultValue={fmtPaiseToInput(ext?.fullPurchasePaise)} hint="Optional outright purchase" />
        <div className="md:col-span-3">
          <TextField name="description" label="Description" defaultValue={values?.description ?? ''} error={errors.description} hint="Up to 500 characters" />
        </div>
      </section>

      {/* 2. Included Features */}
      <section className="grid gap-3 rounded-control border border-line bg-cream/30 p-4">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-burgundy">2. Included Features</h3>
        <div className="rounded-control border border-gold/40 bg-card p-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-burgundy">
            <Lock className="h-3.5 w-3.5 text-gold" />
            Essential Core Features ({ESSENTIAL_CORE_FEATURES.length} locked — automatically included in every plan)
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            QR access, store branding, catalogue browsing, product & category management, dashboard, Usage &amp; Limits, support, and security are always enabled.
          </p>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {PREMIUM_FEATURE_KEYS.map((key) => (
            <CheckField key={key} name={`feature_${key}`} label={PLAN_FEATURE_LABELS[key]} defaultChecked={features[key] !== false} />
          ))}
        </div>
      </section>

      {/* 3. Business Resource Limits */}
      <section className="grid gap-3 rounded-control border border-line bg-cream/30 p-4 md:grid-cols-3">
        <h3 className="md:col-span-3 text-sm font-semibold uppercase tracking-wider text-burgundy">3. Business Resource Limits</h3>
        <TextField name="maxProducts" label="Products limit" inputMode="numeric" defaultValue={values?.maxProducts ? String(values.maxProducts) : ''} error={errors.maxProducts} hint="Required unless unlimited" />
        <CheckField name="productsUnlimited" label="Unlimited products (explicit)" defaultChecked={values?.productsUnlimited} />
        <div className="hidden md:block" />
        <TextField name="maxUsers" label="Staff accounts limit" inputMode="numeric" defaultValue={values?.maxUsers ? String(values.maxUsers) : '5'} error={errors.maxUsers} hint="Owners, managers, staff" />
        <CheckField name="usersUnlimited" label="Unlimited staff (explicit)" defaultChecked={values?.usersUnlimited} />
        <div className="hidden md:block" />
        {businessDefs.map((def) => (
          <TextField
            key={def.key}
            name={`limit_${def.key}`}
            label={`${def.label} (${def.unit})`}
            inputMode="numeric"
            defaultValue={getLimitDefault(def.key)}
            hint={def.resetsMonthly ? 'Resets monthly (IST)' : 'Permanent cap'}
          />
        ))}
      </section>

      {/* 4. Storage and Infrastructure Limits */}
      <section className="grid gap-3 rounded-control border border-line bg-cream/30 p-4 md:grid-cols-3">
        <h3 className="md:col-span-3 text-sm font-semibold uppercase tracking-wider text-burgundy">4. Storage &amp; Infrastructure Limits</h3>
        {storageDefs.map((def) => (
          <TextField
            key={def.key}
            name={`limit_${def.key}`}
            label={`${def.label} (${def.unit})`}
            inputMode="numeric"
            defaultValue={getLimitDefault(def.key)}
            hint={def.providerNote ?? (def.resetsMonthly ? 'Resets monthly' : 'Permanent cap')}
          />
        ))}
      </section>

      {/* 5. Third-Party Service Limits */}
      <section className="grid gap-3 rounded-control border border-line bg-cream/30 p-4 md:grid-cols-3">
        <h3 className="md:col-span-3 text-sm font-semibold uppercase tracking-wider text-burgundy">5. Third-Party Service Limits</h3>
        {serviceDefs.map((def) => (
          <TextField
            key={def.key}
            name={`limit_${def.key}`}
            label={`${def.label} (${def.unit})`}
            inputMode="numeric"
            defaultValue={getLimitDefault(def.key)}
            hint={def.providerNote}
          />
        ))}
      </section>

      {/* 6. Add-on Configuration */}
      <section className="grid gap-3 rounded-control border border-line bg-cream/30 p-4 md:grid-cols-2">
        <h3 className="md:col-span-2 text-sm font-semibold uppercase tracking-wider text-burgundy">6. Add-on Configuration &amp; Availability</h3>
        <CheckField name="allowCapacityAddons" label="Allow store-specific capacity add-ons" defaultChecked={ext?.addonConfig?.allowCapacityAddons !== false} />
        <CheckField name="allowFeatureAddons" label="Allow store-specific feature add-ons" defaultChecked={ext?.addonConfig?.allowFeatureAddons !== false} />
        <div className="md:col-span-2">
          <TextField name="addonNotes" label="Add-on commercial notes" defaultValue={typeof ext?.addonConfig?.addonNotes === 'string' ? ext.addonConfig.addonNotes : ''} hint="Prices for store add-ons are configured individually per store" />
        </div>
        <CheckField name="isActive" label="Active for new assignments &amp; public pricing" defaultChecked={values?.isActive ?? true} />
      </section>
    </div>
  );
}

export function PlanForm() {
  const [state, action, pending] = useActionState(createPlanAction, INITIAL);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-4 rounded-card border border-line bg-card p-5 md:grid-cols-3" noValidate>
      <PlanFields errors={e} codeEditable />
      <FormMessage ok={state.ok} message={state.message} />
      <div className="md:col-span-3"><Button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Create plan'}</Button></div>
    </form>
  );
}

export interface EditablePlan {
  id: string;
  code: string;
  name: string;
  description: string | null;
  billing_interval: string;
  price_paise: number;
  max_products: number | null;
  products_unlimited: boolean;
  max_users: number | null;
  users_unlimited: boolean;
  is_active: boolean;
  features: Record<string, unknown> | null;
  extended?: PlanExtendedConfig;
}

/**
 * Edits a plan. Limits and feature switches apply at once to every store on the plan.
 * The price applies to new assignments and renewals, not to payments already recorded.
 */
export function PlanEditForm({ plan }: { plan: EditablePlan }) {
  const [state, action, pending] = useActionState(updatePlanAction.bind(null, plan.id), INITIAL);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-4 p-5 md:grid-cols-3" noValidate>
      <PlanFields
        codeEditable={false}
        errors={e}
        values={{
          code: plan.code,
          name: plan.name,
          description: plan.description,
          priceRupees: (plan.price_paise / 100).toFixed(2),
          maxProducts: plan.max_products,
          productsUnlimited: plan.products_unlimited,
          maxUsers: plan.max_users,
          usersUnlimited: plan.users_unlimited,
          isActive: plan.is_active,
          billingInterval: plan.billing_interval,
          features: plan.features ?? {},
          extended: plan.extended,
        }}
      />
      <FormMessage ok={state.ok} message={state.message} />
      <div className="md:col-span-3"><Button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save plan'}</Button></div>
    </form>
  );
}

export function AssignForm({ stores, plans }: { stores: { id: string; name: string }[]; plans: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(assignSubscriptionAction, INITIAL);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-4 rounded-card border border-line bg-card p-5 md:grid-cols-2" noValidate>
      <SelectField name="storeId" label="Store" error={e.storeId}>
        <option value="">Choose a store</option>
        {stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </SelectField>
      <SelectField name="planId" label="Plan" error={e.planId}>
        <option value="">Choose a plan</option>
        {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </SelectField>
      <SelectField name="status" label="Status" defaultValue="active" error={e.status}>
        <option value="trialing">Trialing</option>
        <option value="active">Active</option>
        <option value="grace">Grace</option>
      </SelectField>
      <div />
      <TextField name="periodStart" label="Period start" type="date" error={e.periodStart} />
      <TextField name="periodEnd" label="Period end" type="date" error={e.periodEnd} />
      <FormMessage ok={state.ok} message={state.message} />
      <div className="md:col-span-2"><Button type="submit" disabled={pending}>{pending ? 'Assigning…' : 'Assign subscription'}</Button></div>
    </form>
  );
}

export function RenewForm({ id }: { id: string }) {
  const bound = renewSubscriptionAction;
  const [state, action, pending] = useActionState(bound, INITIAL);
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="id" value={id} />
      <TextField name="periodEnd" label="New end date" type="date" error={state.fieldErrors?.periodEnd} className="min-w-40" />
      <Button type="submit" disabled={pending} variant="secondary">{pending ? 'Renewing…' : 'Renew'}</Button>
      {state.message ? <span className={`text-xs ${state.ok ? 'text-success' : 'text-danger'}`}>{state.message}</span> : null}
    </form>
  );
}

export function AllowanceForm({ stores }: { stores: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(grantAllowanceAction, INITIAL);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-4 rounded-card border border-line bg-card p-5 md:grid-cols-2" noValidate>
      <SelectField name="storeId" label="Store without a subscription" error={e.storeId}>
        <option value="">Choose a store</option>
        {stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </SelectField>
      <TextField name="expiresOn" label="Allowance ends on" placeholder="YYYY-MM-DD" hint="Between tomorrow and 90 days from today" error={e.expiresOn} />
      <TextField name="reason" label="Reason" error={e.reason} hint="Recorded in the audit log" />
      <FormMessage ok={state.ok} message={state.message} />
      <div className="md:col-span-2"><Button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Grant allowance'}</Button></div>
    </form>
  );
}
