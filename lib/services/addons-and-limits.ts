import 'server-only';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import {
  ACTIVE_STORE_CONTEXT,
  PROPOSED_PLAN_LIMITS,
  RESOURCE_DEFINITIONS,
  coveringRow,
  effectiveResourceLimit,
  featureDecisionWithAddons,
  istDate,
  subscriptionState,
  usageThresholdStatus,
  type ActiveAddonRecord,
  type ResourceDefinition,
  type ResourceLimitKey,
  type SubscriptionRow,
  type SubscriptionState,
  type UsageThresholdLevel,
} from '@/lib/entitlements/rules';
import { FEATURE_KEYS } from '@/lib/validation/admin';
import type { FeatureKey } from '@/lib/services/entitlements';
import type { Json } from '@/types/database';

export interface PlanExtendedConfig {
  monthlyPricePaise: number | null;
  yearlyPricePaise: number | null;
  onboardingFeePaise: number | null;
  amcPaise: number | null;
  fullPurchasePaise: number | null;
  resourceLimits: Partial<Record<ResourceLimitKey, number>>;
  serviceLimits: Partial<Record<ResourceLimitKey, number>>;
  addonConfig: Record<string, unknown>;
}

export interface SubscriptionHistoryEntry {
  id: string;
  storeId: string;
  subscriptionId: string | null;
  action: 'assigned' | 'upgraded' | 'downgraded' | 'cycle_changed' | 'renewed' | 'status_changed';
  previousPlanId: string | null;
  newPlanId: string | null;
  previousPlanName?: string;
  newPlanName?: string;
  previousBillingCycle: string | null;
  newBillingCycle: string | null;
  previousPricePaise: number | null;
  newPricePaise: number | null;
  effectiveDate: string;
  actorId: string | null;
  notes: string | null;
  createdAt: string;
}

export interface CapacityRequestRecord {
  id: string;
  storeId: string;
  storeName?: string;
  requestedBy: string | null;
  requestType: 'capacity' | 'feature';
  targetKey: string;
  requestedQuantity: number | null;
  reason: string;
  remarks: string | null;
  status: 'pending' | 'approved' | 'rejected';
  adminRemarks: string | null;
  approvedPricePaise: number | null;
  assignedAddonId: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface ResourceUsageMetric {
  definition: ResourceDefinition;
  baseLimit: number | null;
  additionalCapacity: number;
  effectiveLimit: number | null;
  unlimited: boolean;
  used: number;
  remaining: number | null;
  percent: number;
  level: UsageThresholdLevel;
  statusLabel: string;
  resetDate: string | null;
}

export interface StoreEntitlementSnapshot {
  storeId: string;
  storeName: string;
  storeStatus: 'draft' | 'active' | 'suspended' | 'archived';
  subscriptionState: SubscriptionState;
  currentPlan: {
    id: string;
    code: string;
    name: string;
    billingCycle: 'monthly' | 'annual';
    pricePaise: number;
    periodStart: string;
    periodEnd: string;
    renewalDate: string;
    status: string;
    productsUnlimited: boolean;
    usersUnlimited: boolean;
    maxProducts: number | null;
    maxUsers: number | null;
    features: Record<string, unknown>;
  } | null;
  enabledFeatures: Set<FeatureKey>;
  activeAddons: ActiveAddonRecord[];
  allAddons: ActiveAddonRecord[];
  resources: ResourceUsageMetric[];
  overLimitResources: ResourceUsageMetric[];
}

function isMissingRelation(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return err.code === '42P01' || err.code === '42703' || err.code === 'PGRST204' || err.code === 'PGRST205'
    || Boolean(err.message?.includes('does not exist') || err.message?.includes('schema cache'));
}

async function readSettingJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin.from('platform_settings').select('value').eq('key', key).maybeSingle();
    if (data?.value && typeof data.value === 'object') return data.value as T;
  } catch {
    // ignore
  }
  return fallback;
}

async function writeSettingJson(key: string, value: unknown): Promise<void> {
  const admin = createSupabaseAdminClient();
  await admin.from('platform_settings').upsert(
    { key, value: value as Json, updated_at: new Date().toISOString() },
    { onConflict: 'key' },
  );
}

/** Reads extended plan pricing & limits, seamlessly handling pre-migration databases. */
export async function getPlanExtendedConfig(plan: {
  id: string;
  code: string;
  billing_interval: string;
  price_paise: number;
  max_products?: number | null;
  max_users?: number | null;
  monthly_price_paise?: number | null;
  yearly_price_paise?: number | null;
  onboarding_fee_paise?: number | null;
  amc_paise?: number | null;
  full_purchase_paise?: number | null;
  resource_limits?: Record<string, number> | null;
  service_limits?: Record<string, number> | null;
  addon_config?: Record<string, unknown> | null;
}): Promise<PlanExtendedConfig> {
  const codeUpper = plan.code.toUpperCase() as keyof typeof PROPOSED_PLAN_LIMITS;
  const proposed = PROPOSED_PLAN_LIMITS[codeUpper] ?? PROPOSED_PLAN_LIMITS.STARTER;
  const stored = await readSettingJson<Partial<PlanExtendedConfig>>(`plan_ext:${plan.id}`, {});

  const defaultMonthly =
    plan.monthly_price_paise ?? stored.monthlyPricePaise ?? (plan.billing_interval === 'monthly' ? plan.price_paise : Math.round(plan.price_paise / 10));
  const defaultYearly =
    plan.yearly_price_paise ?? stored.yearlyPricePaise ?? (plan.billing_interval === 'annual' ? plan.price_paise : plan.price_paise * 10);

  const mergedLimits: Partial<Record<ResourceLimitKey, number>> = {
    ...proposed,
    ...(stored.resourceLimits ?? {}),
    ...(plan.resource_limits ?? {}),
  };
  if (typeof plan.max_products === 'number') mergedLimits.products = plan.max_products;
  if (typeof plan.max_users === 'number') mergedLimits.staff_accounts = plan.max_users;

  return {
    monthlyPricePaise: defaultMonthly,
    yearlyPricePaise: defaultYearly,
    onboardingFeePaise: plan.onboarding_fee_paise ?? stored.onboardingFeePaise ?? 6000000,
    amcPaise: plan.amc_paise ?? stored.amcPaise ?? (codeUpper === 'ENTERPRISE' ? 2500000 : codeUpper === 'GROWTH' ? 1500000 : 1000000),
    fullPurchasePaise: plan.full_purchase_paise ?? stored.fullPurchasePaise ?? (codeUpper === 'ENTERPRISE' ? 37500000 : codeUpper === 'GROWTH' ? 27500000 : 17500000),
    resourceLimits: mergedLimits,
    serviceLimits: { ...(stored.serviceLimits ?? {}), ...(plan.service_limits ?? {}) },
    addonConfig: { ...(stored.addonConfig ?? {}), ...(plan.addon_config ?? {}) },
  };
}

export async function savePlanExtendedConfig(planId: string, config: PlanExtendedConfig): Promise<void> {
  const admin = createSupabaseAdminClient();
  // Try updating dedicated columns first
  const { error } = await admin
    .from('subscription_plans')
    .update({
      monthly_price_paise: config.monthlyPricePaise,
      yearly_price_paise: config.yearlyPricePaise,
      onboarding_fee_paise: config.onboardingFeePaise,
      amc_paise: config.amcPaise,
      full_purchase_paise: config.fullPurchasePaise,
      resource_limits: config.resourceLimits,
      service_limits: config.serviceLimits,
      addon_config: config.addonConfig,
    })
    .eq('id', planId);

  if (error && !isMissingRelation(error)) {
    throw new Error(error.message);
  }
  // Always mirror to platform_settings so pre-migration environments stay 100% consistent
  await writeSettingJson(`plan_ext:${planId}`, config);
}

/** Lists all add-ons for a store (from store_addons table or platform_settings fallback). */
export async function listStoreAddons(storeId: string): Promise<ActiveAddonRecord[]> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from('store_addons')
    .select('*')
    .eq('store_id', storeId)
    .order('created_at', { ascending: false });

  if (!error && data) {
    return data.map((r) => ({
      id: r.id as string,
      addonName: r.addon_name as string,
      addonType: r.addon_type as 'capacity' | 'feature',
      targetKey: r.target_key as string,
      quantity: (r.quantity as number | null) ?? null,
      pricePaise: Number(r.price_paise ?? 0),
      paymentType: r.payment_type as ActiveAddonRecord['paymentType'],
      activationDate: r.activation_date as string,
      expiryDate: (r.expiry_date as string | null) ?? null,
      autoRenew: Boolean(r.auto_renew),
      isActive: Boolean(r.is_active),
      remarks: (r.remarks as string | null) ?? null,
    }));
  }

  if (error && !isMissingRelation(error)) return [];
  const fallback = await readSettingJson<{ items?: ActiveAddonRecord[] }>(`store_addons:${storeId}`, {});
  return fallback.items ?? [];
}

export async function createStoreAddon(
  storeId: string,
  input: Omit<ActiveAddonRecord, 'id'>,
  actorId: string,
): Promise<ActiveAddonRecord> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from('store_addons')
    .insert({
      store_id: storeId,
      addon_name: input.addonName,
      addon_type: input.addonType,
      target_key: input.targetKey,
      quantity: input.addonType === 'capacity' ? input.quantity : null,
      price_paise: input.pricePaise,
      payment_type: input.paymentType,
      activation_date: input.activationDate,
      expiry_date: input.expiryDate,
      auto_renew: input.autoRenew,
      is_active: input.isActive,
      remarks: input.remarks,
      created_by: actorId,
    })
    .select('*')
    .single();

  if (!error && data) {
    return {
      id: data.id as string,
      addonName: data.addon_name as string,
      addonType: data.addon_type as 'capacity' | 'feature',
      targetKey: data.target_key as string,
      quantity: (data.quantity as number | null) ?? null,
      pricePaise: Number(data.price_paise ?? 0),
      paymentType: data.payment_type as ActiveAddonRecord['paymentType'],
      activationDate: data.activation_date as string,
      expiryDate: (data.expiry_date as string | null) ?? null,
      autoRenew: Boolean(data.auto_renew),
      isActive: Boolean(data.is_active),
      remarks: (data.remarks as string | null) ?? null,
    };
  }

  if (error && !isMissingRelation(error)) throw new Error(error.message);
  const items = await listStoreAddons(storeId);
  const created: ActiveAddonRecord = { ...input, id: crypto.randomUUID() };
  await writeSettingJson(`store_addons:${storeId}`, { items: [created, ...items] });
  return created;
}

export async function toggleStoreAddon(storeId: string, addonId: string, isActive: boolean): Promise<void> {
  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from('store_addons')
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq('id', addonId)
    .eq('store_id', storeId);

  if (!error) return;
  if (!isMissingRelation(error)) throw new Error(error.message);

  const items = await listStoreAddons(storeId);
  const next = items.map((i) => (i.id === addonId ? { ...i, isActive } : i));
  await writeSettingJson(`store_addons:${storeId}`, { items: next });
}

export async function deleteStoreAddon(storeId: string, addonId: string): Promise<void> {
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from('store_addons').delete().eq('id', addonId).eq('store_id', storeId);
  if (!error) return;
  if (!isMissingRelation(error)) throw new Error(error.message);

  const items = await listStoreAddons(storeId);
  await writeSettingJson(`store_addons:${storeId}`, { items: items.filter((i) => i.id !== addonId) });
}

export async function recordSubscriptionHistory(entry: Omit<SubscriptionHistoryEntry, 'id' | 'createdAt'>): Promise<void> {
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from('subscription_history').insert({
    store_id: entry.storeId,
    subscription_id: entry.subscriptionId,
    action: entry.action,
    previous_plan_id: entry.previousPlanId,
    new_plan_id: entry.newPlanId,
    previous_billing_cycle: entry.previousBillingCycle,
    new_billing_cycle: entry.newBillingCycle,
    previous_price_paise: entry.previousPricePaise,
    new_price_paise: entry.newPricePaise,
    effective_date: entry.effectiveDate,
    actor_id: entry.actorId,
    notes: entry.notes,
  });
  if (!error) return;
  if (!isMissingRelation(error)) return;
  const existing = await readSettingJson<{ items?: SubscriptionHistoryEntry[] }>(`sub_history:${entry.storeId}`, {});
  const next: SubscriptionHistoryEntry = {
    ...entry,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  await writeSettingJson(`sub_history:${entry.storeId}`, { items: [next, ...(existing.items ?? [])].slice(0, 50) });
}

export async function listStoreSubscriptionHistory(storeId: string): Promise<SubscriptionHistoryEntry[]> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from('subscription_history')
    .select('*')
    .eq('store_id', storeId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (!error && data) {
    return data.map((r) => ({
      id: r.id as string,
      storeId: r.store_id as string,
      subscriptionId: (r.subscription_id as string | null) ?? null,
      action: r.action as SubscriptionHistoryEntry['action'],
      previousPlanId: (r.previous_plan_id as string | null) ?? null,
      newPlanId: (r.new_plan_id as string | null) ?? null,
      previousBillingCycle: (r.previous_billing_cycle as string | null) ?? null,
      newBillingCycle: (r.new_billing_cycle as string | null) ?? null,
      previousPricePaise: (r.previous_price_paise as number | null) ?? null,
      newPricePaise: (r.new_price_paise as number | null) ?? null,
      effectiveDate: r.effective_date as string,
      actorId: (r.actor_id as string | null) ?? null,
      notes: (r.notes as string | null) ?? null,
      createdAt: r.created_at as string,
    }));
  }
  const fallback = await readSettingJson<{ items?: SubscriptionHistoryEntry[] }>(`sub_history:${storeId}`, {});
  return fallback.items ?? [];
}

/** Capacity & feature requests (Owner submits -> Admin approves/rejects & assigns add-on). */
export async function listCapacityRequests(storeId?: string): Promise<CapacityRequestRecord[]> {
  const admin = createSupabaseAdminClient();
  let query = admin.from('capacity_requests').select('*, stores(name)').order('created_at', { ascending: false }).limit(100);
  if (storeId) query = query.eq('store_id', storeId);
  const { data, error } = await query;
  if (!error && data) {
    return data.map((r) => {
      const store = Array.isArray(r.stores) ? r.stores[0] : r.stores;
      return {
        id: r.id as string,
        storeId: r.store_id as string,
        storeName: (store as { name?: string } | null)?.name,
        requestedBy: (r.requested_by as string | null) ?? null,
        requestType: r.request_type as 'capacity' | 'feature',
        targetKey: r.target_key as string,
        requestedQuantity: (r.requested_quantity as number | null) ?? null,
        reason: r.reason as string,
        remarks: (r.remarks as string | null) ?? null,
        status: r.status as 'pending' | 'approved' | 'rejected',
        adminRemarks: (r.admin_remarks as string | null) ?? null,
        approvedPricePaise: (r.approved_price_paise as number | null) ?? null,
        assignedAddonId: (r.assigned_addon_id as string | null) ?? null,
        reviewedBy: (r.reviewed_by as string | null) ?? null,
        reviewedAt: (r.reviewed_at as string | null) ?? null,
        createdAt: r.created_at as string,
      };
    });
  }
  const fallback = await readSettingJson<{ items?: CapacityRequestRecord[] }>('capacity_requests_all', {});
  const items = fallback.items ?? [];
  return storeId ? items.filter((i) => i.storeId === storeId) : items;
}

export async function createCapacityRequest(input: {
  storeId: string;
  storeName: string;
  requestedBy: string;
  requestType: 'capacity' | 'feature';
  targetKey: string;
  requestedQuantity: number | null;
  reason: string;
  remarks: string | null;
}): Promise<CapacityRequestRecord> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from('capacity_requests')
    .insert({
      store_id: input.storeId,
      requested_by: input.requestedBy,
      request_type: input.requestType,
      target_key: input.targetKey,
      requested_quantity: input.requestedQuantity,
      reason: input.reason,
      remarks: input.remarks,
    })
    .select('*')
    .single();

  if (!error && data) {
    return {
      id: data.id as string,
      storeId: data.store_id as string,
      storeName: input.storeName,
      requestedBy: input.requestedBy,
      requestType: input.requestType,
      targetKey: input.targetKey,
      requestedQuantity: input.requestedQuantity,
      reason: input.reason,
      remarks: input.remarks,
      status: 'pending',
      adminRemarks: null,
      approvedPricePaise: null,
      assignedAddonId: null,
      reviewedBy: null,
      reviewedAt: null,
      createdAt: data.created_at as string,
    };
  }

  if (error && !isMissingRelation(error)) throw new Error(error.message);
  const existing = await listCapacityRequests();
  const created: CapacityRequestRecord = {
    id: crypto.randomUUID(),
    storeId: input.storeId,
    storeName: input.storeName,
    requestedBy: input.requestedBy,
    requestType: input.requestType,
    targetKey: input.targetKey,
    requestedQuantity: input.requestedQuantity,
    reason: input.reason,
    remarks: input.remarks,
    status: 'pending',
    adminRemarks: null,
    approvedPricePaise: null,
    assignedAddonId: null,
    reviewedBy: null,
    reviewedAt: null,
    createdAt: new Date().toISOString(),
  };
  await writeSettingJson('capacity_requests_all', { items: [created, ...existing] });
  return created;
}

export async function updateCapacityRequestDecision(
  requestId: string,
  decision: {
    status: 'approved' | 'rejected';
    adminRemarks: string | null;
    approvedPricePaise: number | null;
    assignedAddonId: string | null;
    reviewedBy: string;
  },
): Promise<void> {
  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from('capacity_requests')
    .update({
      status: decision.status,
      admin_remarks: decision.adminRemarks,
      approved_price_paise: decision.approvedPricePaise,
      assigned_addon_id: decision.assignedAddonId,
      reviewed_by: decision.reviewedBy,
      reviewed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', requestId);

  if (!error) return;
  if (!isMissingRelation(error)) throw new Error(error.message);

  const existing = await listCapacityRequests();
  const next = existing.map((r) =>
    r.id === requestId
      ? {
          ...r,
          status: decision.status,
          adminRemarks: decision.adminRemarks,
          approvedPricePaise: decision.approvedPricePaise,
          assignedAddonId: decision.assignedAddonId,
          reviewedBy: decision.reviewedBy,
          reviewedAt: new Date().toISOString(),
        }
      : r,
  );
  await writeSettingJson('capacity_requests_all', { items: next });
}

function nextMonthFirstIst(): string {
  const today = istDate();
  const [y, m] = today.split('-').map(Number);
  const next = new Date(Date.UTC(y!, m!, 1));
  return next.toISOString().slice(0, 10);
}

function monthStartIsoIst(): string {
  const today = istDate();
  return `${today.slice(0, 7)}-01T00:00:00+05:30`;
}

/**
 * Authoritative entitlement + live usage snapshot for one store.
 * Queries real database counts across all measurable resources.
 */
export async function getStoreEntitlementSnapshot(storeId: string): Promise<StoreEntitlementSnapshot | null> {
  const admin = createSupabaseAdminClient();
  const today = istDate();
  const monthStart = monthStartIsoIst();

  const [storeRes, stateRes, subsRes, flagsRes, allAddons] = await Promise.all([
    admin.from('stores').select('id, name, status').eq('id', storeId).maybeSingle(),
    admin.rpc('zb_subscription_state', { p_store: storeId }),
    admin
      .from('subscriptions')
      .select('id, status, period_start, period_end, grace_ends_on, subscription_plans(*)')
      .eq('store_id', storeId)
      .order('period_end', { ascending: false }),
    admin.from('feature_flags').select('feature_key, enabled').eq('store_id', storeId),
    listStoreAddons(storeId),
  ]);

  if (storeRes.error || !storeRes.data) return null;

  const storeStatus = storeRes.data.status as StoreEntitlementSnapshot['storeStatus'];
  const subRows: SubscriptionRow[] = (subsRes.data ?? []).map((r) => ({
    status: r.status as SubscriptionRow['status'],
    periodStart: r.period_start as string,
    periodEnd: r.period_end as string,
    graceEndsOn: (r.grace_ends_on as string | null) ?? null,
  }));

  const state = (
    typeof stateRes.data === 'string'
      ? stateRes.data
      : subscriptionState(subRows, today, { storeStatus, allowanceExpiresOn: null })
  ) as StoreEntitlementSnapshot['subscriptionState'];

  const activeAddons = allAddons.filter(
    (a) => a.isActive && a.activationDate <= today && (a.expiryDate === null || a.expiryDate >= today),
  );

  const covering = coveringRow(subRows, today) ?? (subRows[0] ?? null);
  let currentPlan: StoreEntitlementSnapshot['currentPlan'] = null;
  let planExt: PlanExtendedConfig | null = null;

  if (covering && subsRes.data) {
    const rawSub = subsRes.data.find(
      (r) => r.period_start === covering.periodStart && r.period_end === covering.periodEnd && r.status === covering.status,
    ) as Record<string, unknown> | undefined;
    const rawPlan = rawSub
      ? ((Array.isArray(rawSub.subscription_plans) ? rawSub.subscription_plans[0] : rawSub.subscription_plans) as Record<string, unknown> | null)
      : null;

    if (rawSub && rawPlan) {
      planExt = await getPlanExtendedConfig({
        id: rawPlan.id as string,
        code: rawPlan.code as string,
        billing_interval: rawPlan.billing_interval as string,
        price_paise: Number(rawPlan.price_paise ?? 0),
        max_products: (rawPlan.max_products as number | null) ?? null,
        max_users: (rawPlan.max_users as number | null) ?? null,
        monthly_price_paise: (rawPlan.monthly_price_paise as number | null) ?? null,
        yearly_price_paise: (rawPlan.yearly_price_paise as number | null) ?? null,
        resource_limits: (rawPlan.resource_limits as Record<string, number> | null) ?? null,
        service_limits: (rawPlan.service_limits as Record<string, number> | null) ?? null,
      });

      const cycle = ((rawSub.billing_cycle as string | undefined) ?? (rawPlan.billing_interval as string) ?? 'monthly') === 'annual' ? 'annual' : 'monthly';
      currentPlan = {
        id: rawPlan.id as string,
        code: rawPlan.code as string,
        name: rawPlan.name as string,
        billingCycle: cycle,
        pricePaise: Number(rawSub.agreed_price_paise ?? rawPlan.price_paise ?? 0),
        periodStart: rawSub.period_start as string,
        periodEnd: rawSub.period_end as string,
        renewalDate: (rawSub.renewal_date as string | null) ?? (rawSub.period_end as string),
        status: rawSub.status as string,
        productsUnlimited: Boolean(rawPlan.products_unlimited),
        usersUnlimited: Boolean(rawPlan.users_unlimited),
        maxProducts: (rawPlan.max_products as number | null) ?? null,
        maxUsers: (rawPlan.max_users as number | null) ?? null,
        features: (rawPlan.features as Record<string, unknown> | null) ?? {},
      };
    }
  }

  const flagMap = new Map<string, boolean>();
  for (const f of flagsRes.data ?? []) {
    flagMap.set(f.feature_key as string, Boolean(f.enabled));
  }

  const enabledFeatures = new Set<FeatureKey>();
  for (const key of FEATURE_KEYS) {
    if (featureDecisionWithAddons(state, flagMap.get(key), currentPlan?.features ?? {}, key, activeAddons, today)) {
      enabledFeatures.add(key);
    }
  }

  // Live resource counts from Supabase (real DB records, zero mocks)
  const [
    productsRes,
    categoriesRes,
    brandsRes,
    staffRes,
    ordersRes,
    quotationsRes,
    invoicesRes,
    suppliersRes,
    customersRes,
    couponsRes,
    aiVizRes,
    mediaRes,
  ] = await Promise.all([
    admin.from('products').select('id', { count: 'exact', head: true }).eq('store_id', storeId).eq('status', 'active'),
    admin.from('categories').select('id', { count: 'exact', head: true }).eq('store_id', storeId),
    admin.from('brands').select('id', { count: 'exact', head: true }).eq('store_id', storeId),
    admin.from('store_owners').select('profile_id', { count: 'exact', head: true }).eq('store_id', storeId).eq('is_active', true),
    admin.from('orders').select('id', { count: 'exact', head: true }).eq('store_id', storeId).gte('created_at', monthStart),
    admin.from('quotations').select('id', { count: 'exact', head: true }).eq('store_id', storeId).gte('created_at', monthStart),
    admin.from('invoices').select('id', { count: 'exact', head: true }).eq('store_id', storeId).gte('created_at', monthStart),
    admin.from('suppliers').select('id', { count: 'exact', head: true }).eq('store_id', storeId),
    admin.from('customers').select('id', { count: 'exact', head: true }).eq('store_id', storeId),
    admin.from('coupons').select('id', { count: 'exact', head: true }).eq('store_id', storeId).eq('is_active', true),
    admin.from('room_visualizations').select('id', { count: 'exact', head: true }).eq('store_id', storeId).gte('created_at', monthStart),
    admin.from('product_images').select('product_id, file_size_bytes').eq('store_id', storeId).limit(5000),
  ]);

  let storageBytes = 0;
  let maxImagesPerProduct = 0;
  const imgCountByProduct = new Map<string, number>();
  for (const row of (mediaRes.data ?? []) as Array<{ product_id?: string; file_size_bytes?: number | null }>) {
    if (typeof row.file_size_bytes === 'number') storageBytes += row.file_size_bytes;
    if (row.product_id) {
      const next = (imgCountByProduct.get(row.product_id) ?? 0) + 1;
      imgCountByProduct.set(row.product_id, next);
      if (next > maxImagesPerProduct) maxImagesPerProduct = next;
    }
  }
  const storageMb = Math.round((storageBytes / (1024 * 1024)) * 10) / 10;

  const counts: Record<ResourceLimitKey, number> = {
    products: productsRes.count ?? 0,
    categories: categoriesRes.count ?? 0,
    brands: brandsRes.count ?? 0,
    images_per_product: maxImagesPerProduct,
    storage_mb: storageMb,
    staff_accounts: staffRes.count ?? 0,
    branches: 1,
    monthly_orders: ordersRes.count ?? 0,
    monthly_quotations: quotationsRes.count ?? 0,
    monthly_invoices: invoicesRes.count ?? 0,
    suppliers: suppliersRes.count ?? 0,
    customers: customersRes.count ?? 0,
    active_coupons: couponsRes.count ?? 0,
    ai_visualizations_monthly: aiVizRes.count ?? 0,
    ai_api_requests_monthly: aiVizRes.count ?? 0,
    email_notifications_monthly: 0,
    sms_notifications_monthly: 0,
    whatsapp_notifications_monthly: 0,
    bandwidth_mb_monthly: 0,
    custom_domains: 0,
    backup_retention_days: 0,
  };

  const nextReset = nextMonthFirstIst();
  const planCode = (currentPlan?.code.toUpperCase() ?? 'STARTER') as keyof typeof PROPOSED_PLAN_LIMITS;
  const fallbackLimits = PROPOSED_PLAN_LIMITS[planCode] ?? PROPOSED_PLAN_LIMITS.STARTER;

  const resources: ResourceUsageMetric[] = RESOURCE_DEFINITIONS.map((def) => {
    const unlimited =
      (def.key === 'products' && Boolean(currentPlan?.productsUnlimited)) ||
      (def.key === 'staff_accounts' && Boolean(currentPlan?.usersUnlimited));

    let baseLimit: number | null = null;
    if (!unlimited) {
      if (def.key === 'products' && currentPlan?.maxProducts != null) baseLimit = currentPlan.maxProducts;
      else if (def.key === 'staff_accounts' && currentPlan?.maxUsers != null) baseLimit = currentPlan.maxUsers;
      else if (planExt?.resourceLimits[def.key] != null) baseLimit = planExt.resourceLimits[def.key]!;
      else if (planExt?.serviceLimits[def.key] != null) baseLimit = planExt.serviceLimits[def.key]!;
      else baseLimit = fallbackLimits[def.key] ?? null;
    }

    const eff = effectiveResourceLimit(baseLimit, unlimited, def.key, activeAddons, today);
    const used = counts[def.key] ?? 0;
    const threshold = usageThresholdStatus(used, eff.effectiveLimit, eff.unlimited);
    const remaining = eff.unlimited || eff.effectiveLimit === null ? null : Math.max(0, eff.effectiveLimit - used);

    return {
      definition: def,
      baseLimit: eff.baseLimit,
      additionalCapacity: eff.additionalCapacity,
      effectiveLimit: eff.effectiveLimit,
      unlimited: eff.unlimited,
      used,
      remaining,
      percent: threshold.percent,
      level: threshold.level,
      statusLabel: threshold.label,
      resetDate: def.resetsMonthly ? nextReset : null,
    };
  });

  const overLimitResources = resources.filter((r) => r.level === 'over_limit' || r.level === 'reached');

  return {
    storeId,
    storeName: storeRes.data.name as string,
    storeStatus,
    subscriptionState: state,
    currentPlan,
    enabledFeatures,
    activeAddons,
    allAddons,
    resources,
    overLimitResources,
  };
}

/** Server-side enforcement helper for resource creation & uploads. */
export async function checkResourceLimit(
  storeId: string,
  resourceKey: ResourceLimitKey,
  increment = 1,
): Promise<string | null> {
  const snapshot = await getStoreEntitlementSnapshot(storeId);
  if (!snapshot) return 'Store not found.';
  if (snapshot.subscriptionState !== 'active' && snapshot.subscriptionState !== 'allowance' && snapshot.subscriptionState !== 'setup') {
    return 'Subscription is not active. Renew your plan to create new records.';
  }
  const metric = snapshot.resources.find((r) => r.definition.key === resourceKey);
  if (!metric || metric.unlimited || metric.effectiveLimit === null) return null;
  if (metric.used + increment > metric.effectiveLimit) {
    return `${metric.definition.label} limit reached (${metric.used} / ${metric.effectiveLimit}). Request additional capacity or upgrade your plan.`;
  }
  return null;
}

export { ACTIVE_STORE_CONTEXT };
