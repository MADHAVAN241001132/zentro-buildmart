// Pure subscription and feature policy. No imports, so it runs in unit tests without
// the database. The database functions in migration 0030 implement the same rules and
// remain the source of truth for writes; this module drives reads, UI indicators and
// early, friendly refusals in services.

/**
 * setup: draft store, catalogue work only, no quota.
 * allowance: no subscription rows, a platform administrator granted a time-limited allowance.
 * unsubscribed: active store with no subscription and no valid allowance (restricted).
 */
export type SubscriptionState = 'setup' | 'allowance' | 'active' | 'upcoming' | 'expired' | 'unsubscribed';

/** New commercial operations (sales, quotations, guest orders) are allowed in these states. */
export const COMMERCE_STATES: readonly SubscriptionState[] = ['active', 'allowance'];

export type SubscriptionRow = {
  status: 'trialing' | 'active' | 'grace' | 'expired' | 'cancelled';
  periodStart: string; // YYYY-MM-DD
  periodEnd: string;   // YYYY-MM-DD
  graceEndsOn: string | null;
};

export type PlanLimits = {
  maxProducts: number | null;
  productsUnlimited: boolean;
  maxUsers: number | null;
  usersUnlimited: boolean;
  features: Record<string, unknown>;
};

const DAY_MS = 86_400_000;

/** Today's calendar date in India (the business timezone), as YYYY-MM-DD. */
export function istDate(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function covers(row: SubscriptionRow, on: string): boolean {
  if (row.status === 'active' || row.status === 'trialing') {
    return on >= row.periodStart && on <= row.periodEnd;
  }
  if (row.status === 'grace') {
    return on >= row.periodStart && on <= (row.graceEndsOn ?? row.periodEnd);
  }
  return false;
}

export type StoreContext = {
  storeStatus: 'draft' | 'active' | 'suspended' | 'archived';
  allowanceExpiresOn: string | null;
};

/** Classifies a store on a given day (mirrors app.store_subscription_state). */
export function subscriptionState(rows: readonly SubscriptionRow[], on: string, context: StoreContext): SubscriptionState {
  if (rows.length === 0) {
    if (context.allowanceExpiresOn !== null && context.allowanceExpiresOn >= on) return 'allowance';
    return context.storeStatus === 'draft' ? 'setup' : 'unsubscribed';
  }
  if (rows.some((row) => covers(row, on))) return 'active';
  if (rows.some((row) => row.status !== 'cancelled' && row.status !== 'expired' && row.periodStart > on)) {
    return 'upcoming';
  }
  return 'expired';
}

/** The subscription row whose plan applies today: the one that covers the day and ends latest. */
export function coveringRow(rows: readonly SubscriptionRow[], on: string): SubscriptionRow | null {
  const covering = rows.filter((row) => covers(row, on));
  if (covering.length === 0) return null;
  return covering.reduce((best, row) => (row.periodEnd > best.periodEnd ? row : best));
}

/** Whole days from `on` to the end of the current period, or null when no period covers the day. */
export function daysUntilExpiry(rows: readonly SubscriptionRow[], on: string): number | null {
  const row = coveringRow(rows, on);
  if (!row) return null;
  const end = row.status === 'grace' ? row.graceEndsOn ?? row.periodEnd : row.periodEnd;
  return Math.round((Date.parse(end) - Date.parse(on)) / DAY_MS);
}

export const EXPIRY_WARNING_DAYS = 14;

/** Store context for pages that only need subscription-row classification. */
export const ACTIVE_STORE_CONTEXT: StoreContext = { storeStatus: 'active', allowanceExpiresOn: null };

/** True when the current period ends within the warning window (inclusive of today). */
export function isExpiringSoon(rows: readonly SubscriptionRow[], on: string, windowDays = EXPIRY_WARNING_DAYS): boolean {
  const days = daysUntilExpiry(rows, on);
  return days !== null && days >= 0 && days <= windowDays;
}

export type LimitDecision = { allowed: true } | { allowed: false; reason: 'limit_reached' | 'limit_not_configured' };

/**
 * Quota decision. An unlimited plan must set its unlimited flag explicitly; a null limit
 * without that flag is refused, never treated as unlimited.
 */
export function quotaDecision(current: number, limit: number | null, unlimited: boolean): LimitDecision {
  if (unlimited) return { allowed: true };
  if (limit === null) return { allowed: false, reason: 'limit_not_configured' };
  return current < limit ? { allowed: true } : { allowed: false, reason: 'limit_reached' };
}

/**
 * Feature decision, mirroring app.store_feature_allowed:
 * setup and allowance stores are blocked only by an explicit disabled flag; subscribed stores
 * need an active subscription, an enabled flag, and a plan that does not explicitly disable the key.
 */
/**
 * Feature decision — fail-closed.
 *
 * A feature is enabled ONLY when the flag record exists AND is explicitly `true`.
 * Missing flag records (undefined) always mean disabled — no feature is ever
 * assumed available by default.
 *
 * For setup/allowance stores: flag must be explicitly enabled (no default-on).
 * For active stores: flag must be explicitly enabled AND plan must not block it.
 * For all other states: always disabled.
 */
export function featureDecision(
  state: SubscriptionState,
  flagEnabled: boolean | undefined,
  planFeatures: Record<string, unknown>,
  key: string,
): boolean {
  // Fail closed: undefined or false means disabled, always.
  if (flagEnabled !== true) return false;
  // Setup and allowance: flag is the only gate — plan features don't apply.
  if (state === 'setup' || state === 'allowance') return true;
  // Active: also check that the plan doesn't explicitly block the feature.
  if (state !== 'active') return false;
  return planFeatures[key] !== false;
}

/** Keys that gate premium/optional modules. Kept in step with FEATURE_KEYS in lib/validation/admin.ts. */
export const PREMIUM_FEATURE_KEYS = [
  'online_payments',
  'pos_billing',
  'quotations',
  'credit_ledger',
  'delivery',
  'coupons',
  'tile_batches',
  'purchase_orders',
  'suppliers',
  'inventory_management',
  'orders',
  'refund_requests',
  'room_visualiser',
  'qr_scan_analytics',
  'house_project_planner',
  'tile_calculator',
  'product_compare',
  'tamil_language',
  'wishlist',
  'bulk_imports',
  'reports',
  'pdf_exports',
] as const;

export type PremiumFeatureKey = (typeof PREMIUM_FEATURE_KEYS)[number];

/** Newly exposed feature keys that were previously always-on in live stores. */
export const NEW_OPTIONAL_FEATURE_KEYS: readonly PremiumFeatureKey[] = [
  'tile_calculator',
  'product_compare',
  'tamil_language',
  'wishlist',
  'refund_requests',
  'orders',
  'suppliers',
  'inventory_management',
  'pdf_exports',
];

export interface EssentialCoreFeature {
  key: string;
  name: string;
  description: string;
  portal: 'Guest Shopping' | 'Store Owner' | 'System & Security';
  locked: true;
  alwaysEnabled: true;
}

/**
 * Change 8: Essential Core Features that must always be enabled and locked
 * for every store. Cannot be disabled via ordinary feature flags.
 */
export const ESSENTIAL_CORE_FEATURES: readonly EssentialCoreFeature[] = [
  // Guest Shopping
  { key: 'core_qr_access', name: 'QR-Based Store Access', description: 'Customer QR scan entry to the store digital showroom.', portal: 'Guest Shopping', locked: true, alwaysEnabled: true },
  { key: 'core_store_branding', name: 'Store Branding & Info', description: 'Store logo, name, contact details, and operating hours.', portal: 'Guest Shopping', locked: true, alwaysEnabled: true },
  { key: 'core_catalogue_browse', name: 'Product Catalogue & Search', description: 'Browse products, categories, search, filters, details, specs, images, and pricing.', portal: 'Guest Shopping', locked: true, alwaysEnabled: true },
  { key: 'core_responsive_storefront', name: 'Responsive Storefront', description: 'Mobile, tablet, and desktop storefront experience.', portal: 'Guest Shopping', locked: true, alwaysEnabled: true },
  // Store Owner
  { key: 'core_owner_auth', name: 'Owner Authentication & Account', description: 'Secure login, logout, account, and password management.', portal: 'Store Owner', locked: true, alwaysEnabled: true },
  { key: 'core_owner_dashboard', name: 'Owner Dashboard', description: 'Primary store operations overview and KPIs.', portal: 'Store Owner', locked: true, alwaysEnabled: true },
  { key: 'core_product_management', name: 'Basic Product & Category Management', description: 'Create/edit products, categories, and product images (independent of Inventory Management).', portal: 'Store Owner', locked: true, alwaysEnabled: true },
  { key: 'core_qr_management', name: 'Store QR & Branding Management', description: 'Store QR code generation, profile, and essential settings.', portal: 'Store Owner', locked: true, alwaysEnabled: true },
  { key: 'core_subscription_usage', name: 'Subscription & Usage & Limits', description: 'View subscription details, resource consumption, and request capacity.', portal: 'Store Owner', locked: true, alwaysEnabled: true },
  { key: 'core_support', name: 'Support & Assistance', description: 'Submit and track support tickets.', portal: 'Store Owner', locked: true, alwaysEnabled: true },
  // System & Security
  { key: 'core_security_rbac', name: 'Authentication, RBAC & Tenant Isolation', description: 'Row-level tenant isolation, role permissions, and session security.', portal: 'System & Security', locked: true, alwaysEnabled: true },
  { key: 'core_entitlement_enforcement', name: 'Subscription & Limit Enforcement', description: 'Server-side quota, feature permission validation, and audit logging.', portal: 'System & Security', locked: true, alwaysEnabled: true },
];

export type ResourceLimitKey =
  | 'products'
  | 'categories'
  | 'brands'
  | 'images_per_product'
  | 'storage_mb'
  | 'staff_accounts'
  | 'branches'
  | 'monthly_orders'
  | 'monthly_quotations'
  | 'monthly_invoices'
  | 'suppliers'
  | 'customers'
  | 'active_coupons'
  | 'ai_visualizations_monthly'
  | 'ai_api_requests_monthly'
  | 'email_notifications_monthly'
  | 'sms_notifications_monthly'
  | 'whatsapp_notifications_monthly'
  | 'bandwidth_mb_monthly'
  | 'custom_domains'
  | 'backup_retention_days';

export interface ResourceDefinition {
  key: ResourceLimitKey;
  label: string;
  category: 'business' | 'storage' | 'third_party';
  unit: string;
  resetsMonthly: boolean;
  supportsAddon: boolean;
  /** True if the platform actually measures this via live DB/provider records. */
  measurable: boolean;
  providerNote?: string;
}

export const RESOURCE_DEFINITIONS: readonly ResourceDefinition[] = [
  { key: 'products', label: 'Products', category: 'business', unit: 'products', resetsMonthly: false, supportsAddon: true, measurable: true },
  { key: 'categories', label: 'Categories', category: 'business', unit: 'categories', resetsMonthly: false, supportsAddon: true, measurable: true },
  { key: 'brands', label: 'Brands', category: 'business', unit: 'brands', resetsMonthly: false, supportsAddon: true, measurable: true },
  { key: 'images_per_product', label: 'Images per product', category: 'storage', unit: 'images', resetsMonthly: false, supportsAddon: true, measurable: true },
  { key: 'storage_mb', label: 'Cloud storage', category: 'storage', unit: 'MB', resetsMonthly: false, supportsAddon: true, measurable: true },
  { key: 'staff_accounts', label: 'Staff accounts', category: 'business', unit: 'users', resetsMonthly: false, supportsAddon: true, measurable: true },
  { key: 'branches', label: 'Store branches', category: 'business', unit: 'branches', resetsMonthly: false, supportsAddon: true, measurable: true },
  { key: 'monthly_orders', label: 'Monthly orders', category: 'business', unit: 'orders/mo', resetsMonthly: true, supportsAddon: true, measurable: true },
  { key: 'monthly_quotations', label: 'Monthly quotations', category: 'business', unit: 'quotations/mo', resetsMonthly: true, supportsAddon: true, measurable: true },
  { key: 'monthly_invoices', label: 'Monthly invoices', category: 'business', unit: 'invoices/mo', resetsMonthly: true, supportsAddon: true, measurable: true },
  { key: 'suppliers', label: 'Suppliers', category: 'business', unit: 'suppliers', resetsMonthly: false, supportsAddon: true, measurable: true },
  { key: 'customers', label: 'Customer records', category: 'business', unit: 'customers', resetsMonthly: false, supportsAddon: true, measurable: true },
  { key: 'active_coupons', label: 'Active coupons', category: 'business', unit: 'coupons', resetsMonthly: false, supportsAddon: true, measurable: true },
  { key: 'ai_visualizations_monthly', label: 'AI room visualizations', category: 'third_party', unit: 'renders/mo', resetsMonthly: true, supportsAddon: true, measurable: true, providerNote: 'Tracked per store via OpenAI / ComfyUI / HF generation logs' },
  { key: 'ai_api_requests_monthly', label: 'AI API requests', category: 'third_party', unit: 'requests/mo', resetsMonthly: true, supportsAddon: true, measurable: true, providerNote: 'Tracked per store on each AI vision/image call' },
  { key: 'email_notifications_monthly', label: 'Email notifications', category: 'third_party', unit: 'emails/mo', resetsMonthly: true, supportsAddon: true, measurable: false, providerNote: 'Pending provider configuration (no outbound SMTP/Resend provider configured)' },
  { key: 'sms_notifications_monthly', label: 'SMS notifications', category: 'third_party', unit: 'SMS/mo', resetsMonthly: true, supportsAddon: true, measurable: false, providerNote: 'Pending provider configuration (no SMS gateway configured)' },
  { key: 'whatsapp_notifications_monthly', label: 'WhatsApp notifications', category: 'third_party', unit: 'msgs/mo', resetsMonthly: true, supportsAddon: true, measurable: false, providerNote: 'Pending provider configuration (no WhatsApp Business API configured)' },
  { key: 'bandwidth_mb_monthly', label: 'Cloud bandwidth', category: 'storage', unit: 'MB/mo', resetsMonthly: true, supportsAddon: true, measurable: false, providerNote: 'Unavailable at per-tenant granularity on Vercel/Supabase free/pro CDN' },
  { key: 'custom_domains', label: 'Custom domains', category: 'storage', unit: 'domains', resetsMonthly: false, supportsAddon: true, measurable: false, providerNote: 'Pending Vercel domain API integration' },
  { key: 'backup_retention_days', label: 'Backup retention', category: 'storage', unit: 'days', resetsMonthly: false, supportsAddon: false, measurable: false, providerNote: 'Managed at Supabase project tier level' },
];

export const PROPOSED_PLAN_LIMITS: Record<'STARTER' | 'GROWTH' | 'ENTERPRISE', Record<ResourceLimitKey, number>> = {
  STARTER: {
    products: 200, categories: 20, brands: 25, images_per_product: 3, storage_mb: 2048,
    staff_accounts: 3, branches: 1, monthly_orders: 500, monthly_quotations: 100, monthly_invoices: 500,
    suppliers: 25, customers: 1000, active_coupons: 5,
    ai_visualizations_monthly: 0, ai_api_requests_monthly: 0, email_notifications_monthly: 500,
    sms_notifications_monthly: 0, whatsapp_notifications_monthly: 0, bandwidth_mb_monthly: 10240,
    custom_domains: 0, backup_retention_days: 7,
  },
  GROWTH: {
    products: 1000, categories: 50, brands: 100, images_per_product: 5, storage_mb: 10240,
    staff_accounts: 10, branches: 2, monthly_orders: 2500, monthly_quotations: 500, monthly_invoices: 2500,
    suppliers: 100, customers: 5000, active_coupons: 20,
    ai_visualizations_monthly: 50, ai_api_requests_monthly: 100, email_notifications_monthly: 2000,
    sms_notifications_monthly: 250, whatsapp_notifications_monthly: 250, bandwidth_mb_monthly: 51200,
    custom_domains: 1, backup_retention_days: 15,
  },
  ENTERPRISE: {
    products: 5000, categories: 150, brands: 300, images_per_product: 10, storage_mb: 25600,
    staff_accounts: 25, branches: 5, monthly_orders: 10000, monthly_quotations: 2000, monthly_invoices: 10000,
    suppliers: 500, customers: 25000, active_coupons: 100,
    ai_visualizations_monthly: 200, ai_api_requests_monthly: 500, email_notifications_monthly: 10000,
    sms_notifications_monthly: 1000, whatsapp_notifications_monthly: 1000, bandwidth_mb_monthly: 153600,
    custom_domains: 1, backup_retention_days: 30,
  },
};

export type ActiveAddonRecord = {
  id: string;
  addonName: string;
  addonType: 'capacity' | 'feature';
  targetKey: string;
  quantity: number | null;
  pricePaise: number;
  paymentType: 'complimentary' | 'one_time' | 'monthly' | 'annual';
  activationDate: string;
  expiryDate: string | null;
  autoRenew: boolean;
  isActive: boolean;
  remarks: string | null;
};

export function isAddonValidOn(addon: ActiveAddonRecord, on: string): boolean {
  if (!addon.isActive) return false;
  if (addon.activationDate > on) return false;
  if (addon.expiryDate !== null && addon.expiryDate < on) return false;
  return true;
}

/**
 * Centralized feature decision including active store-specific feature add-ons.
 * A globally/store-explicitly disabled optional feature (`flagEnabled === false`) remains
 * unavailable even if included in a plan or assigned as an add-on.
 */
export function featureDecisionWithAddons(
  state: SubscriptionState,
  flagEnabled: boolean | undefined,
  planFeatures: Record<string, unknown>,
  key: string,
  activeAddons: readonly ActiveAddonRecord[],
  on: string = istDate(),
): boolean {
  if (flagEnabled === false) return false;
  if (state === 'setup' || state === 'allowance') return flagEnabled === true;
  if (state !== 'active') return false;
  const hasFeatureAddon = activeAddons.some(
    (a) => a.addonType === 'feature' && a.targetKey === key && isAddonValidOn(a, on),
  );
  if (hasFeatureAddon) return true;
  if (flagEnabled !== true) return false;
  return planFeatures[key] !== false;
}

export function effectiveResourceLimit(
  baseLimit: number | null,
  unlimited: boolean,
  resourceKey: string,
  activeAddons: readonly ActiveAddonRecord[],
  on: string = istDate(),
): { baseLimit: number | null; additionalCapacity: number; effectiveLimit: number | null; unlimited: boolean } {
  const additionalCapacity = activeAddons
    .filter((a) => a.addonType === 'capacity' && a.targetKey === resourceKey && isAddonValidOn(a, on))
    .reduce((sum, a) => sum + Math.max(0, a.quantity ?? 0), 0);
  if (unlimited) {
    return { baseLimit: null, additionalCapacity, effectiveLimit: null, unlimited: true };
  }
  if (baseLimit === null) {
    return { baseLimit: null, additionalCapacity, effectiveLimit: additionalCapacity > 0 ? additionalCapacity : null, unlimited: false };
  }
  return {
    baseLimit,
    additionalCapacity,
    effectiveLimit: baseLimit + additionalCapacity,
    unlimited: false,
  };
}

export type UsageThresholdLevel = 'unlimited' | 'unavailable' | 'normal' | 'approaching' | 'high' | 'reached' | 'over_limit';

export function usageThresholdStatus(used: number, effectiveLimit: number | null, unlimited: boolean): {
  level: UsageThresholdLevel;
  percent: number;
  label: string;
} {
  if (unlimited) return { level: 'unlimited', percent: 0, label: 'Unlimited' };
  if (effectiveLimit === null || effectiveLimit <= 0) {
    return { level: 'unavailable', percent: 0, label: effectiveLimit === 0 ? 'Not included' : 'Not configured' };
  }
  const percent = Math.round((used / effectiveLimit) * 100);
  if (used > effectiveLimit) return { level: 'over_limit', percent, label: 'Over limit' };
  if (used === effectiveLimit) return { level: 'reached', percent: 100, label: 'Capacity reached' };
  if (percent >= 90) return { level: 'high', percent, label: 'High usage warning' };
  if (percent >= 80) return { level: 'approaching', percent, label: 'Approaching limit' };
  return { level: 'normal', percent, label: 'Normal usage' };
}

/** Computes period_end (YYYY-MM-DD) from period_start and billing cycle. */
export function calculatePeriodEnd(periodStart: string, billingCycle: 'monthly' | 'annual'): string {
  const [y, m, d] = periodStart.split('-').map(Number);
  if (!y || !m || !d) return periodStart;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (billingCycle === 'annual') {
    date.setUTCFullYear(date.getUTCFullYear() + 1);
  } else {
    date.setUTCMonth(date.getUTCMonth() + 1);
  }
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

export type LimitCode = 'subscription_inactive' | 'limit_reached' | 'limit_not_configured';

// Order matters: the "not configured" messages also contain "product limit" / "user limit",
// so they are matched first.
const DB_LIMIT_MESSAGES: Array<{ match: string; message: string; code: LimitCode }> = [
  { match: 'no product limit configured', message: 'The plan has no product limit configured. Contact the platform administrator.', code: 'limit_not_configured' },
  { match: 'no user limit configured', message: 'The plan has no user limit configured. Contact the platform administrator.', code: 'limit_not_configured' },
  { match: 'subscription for this store is not active', message: 'The subscription for this store is not active. Renew it to make changes.', code: 'subscription_inactive' },
  { match: 'product limit for the current plan', message: 'The product limit for the current plan has been reached. Archive a product or upgrade the plan.', code: 'limit_reached' },
  { match: 'user limit for the current plan', message: 'The user limit for the current plan has been reached. Deactivate a user or upgrade the plan.', code: 'limit_reached' },
];

/** Matches a database limit message (raised with errcode P0001) to a friendly message. Null when unrelated. */
export function classifyDatabaseLimitMessage(message: string): { code: LimitCode; message: string } | null {
  const hit = DB_LIMIT_MESSAGES.find((rule) => message.includes(rule.match));
  return hit ? { code: hit.code, message: hit.message } : null;
}

export type UsageLevel = 'unlimited' | 'not_configured' | 'ok' | 'near' | 'reached';

export type UsageSummary = {
  used: number;
  limit: number | null;
  remaining: number | null;
  level: UsageLevel;
};

/** Share of the limit at which a near-limit warning appears. */
export const NEAR_LIMIT_RATIO = 0.8;

/**
 * Usage for the Admin screen. Uses the same rule as the database triggers: a count is refused
 * when it is at or above the limit, and an explicit unlimited flag means no limit at all.
 */
export function usageSummary(used: number, limit: number | null, unlimited: boolean): UsageSummary {
  if (unlimited) return { used, limit: null, remaining: null, level: 'unlimited' };
  if (limit === null) return { used, limit: null, remaining: null, level: 'not_configured' };
  const remaining = Math.max(0, limit - used);
  if (used >= limit) return { used, limit, remaining: 0, level: 'reached' };
  if (used >= limit * NEAR_LIMIT_RATIO) return { used, limit, remaining, level: 'near' };
  return { used, limit, remaining, level: 'ok' };
}
