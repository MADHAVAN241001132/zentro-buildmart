import 'server-only';
import { revalidatePath } from 'next/cache';
import { createClient } from '@supabase/supabase-js';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import type { Json } from '@/types/database';

export type StoreDeletionScope = 'store_only' | 'store_and_owner';
export type OwnerDeletionScope = 'owner_only' | 'owner_and_stores';

export interface DeletionBlocker {
  code: string;
  message: string;
  count: number;
}

export interface StoreOwnerSummary {
  profileId: string;
  fullName: string;
  email: string | null;
  role: string;
  isActive: boolean;
  otherStoreCount: number;
  otherStoreNames: string[];
  isPlatformAdmin: boolean;
}

export interface StoreDeletionImpact {
  storeId: string;
  storeName: string;
  storeSlug: string;
  storeStatus: string;
  owners: StoreOwnerSummary[];
  counts: {
    products: number;
    categories: number;
    staff: number;
    customers: number;
    orders: number;
    invoices: number;
    storageFiles: number;
    storageBytes: number;
    estimatedTotalRecords: number;
  };
  subscription: { planName: string; status: string } | null;
  sharedOwnerWarning: string | null;
  sharedStorageFiles: number;
  legalRetentionCount: number;
  blockers: DeletionBlocker[];
}

export interface OwnerStoreSummary {
  storeId: string;
  storeName: string;
  storeSlug: string;
  role: string;
  status: string;
  isActive: boolean;
  productCount: number;
  orderCount: number;
  invoiceCount: number;
}

export interface OwnerDeletionImpact {
  profileId: string;
  fullName: string;
  email: string | null;
  isPlatformAdmin: boolean;
  stores: OwnerStoreSummary[];
  eligibleTransferOwners: { profileId: string; fullName: string; email: string | null }[];
}

export interface DeletionStageResult {
  stage: string;
  status: 'completed' | 'skipped' | 'failed';
  detail?: string;
}

export interface StoreDeletionResult {
  ok: boolean;
  message: string;
  stages: DeletionStageResult[];
  summary?: {
    deletedStoreName: string;
    deletedStoreId: string;
    deletedOwners: string[];
    removedProducts: number;
    removedCategories: number;
    removedDatabaseRecords: number;
    removedStorageFiles: number;
    releasedStorageBytes: number;
    removedMemberships: number;
    retainedLegalRecords: number;
  };
}

export interface OwnerDeletionResult {
  ok: boolean;
  message: string;
  stages: DeletionStageResult[];
  summary?: {
    deletedOwnerName: string;
    deletedOwnerEmail: string | null;
    deletedStores: string[];
    transferredStores: number;
    removedDatabaseRecords: number;
    removedStorageFiles: number;
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function untyped(sb: ReturnType<typeof createSupabaseAdminClient>, table: string): any {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (sb as any).from(table);
}

const MANAGED_BUCKETS = new Set(['store-branding', 'catalogue-images', 'private-photos', 'profile-avatars']);

function parseSupabaseStorageUrl(url: string | null | undefined): { bucket: string; path: string } | null {
  if (!url || typeof url !== 'string') return null;
  const match = url.match(/\/storage\/v1\/object\/(?:public|sign)\/([^/]+)\/([^?#]+)/);
  if (!match) return null;
  const bucket = decodeURIComponent(match[1]!);
  const path = decodeURIComponent(match[2]!);
  if (!MANAGED_BUCKETS.has(bucket) || !path) return null;
  return { bucket, path };
}

export async function verifySuperAdminPassword(adminEmail: string, password: string): Promise<boolean> {
  if (!adminEmail || !password) return false;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return false;
  const client = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.signInWithPassword({ email: adminEmail, password });
  if (error || !data.user) return false;
  return true;
}

async function countTable(
  sb: ReturnType<typeof createSupabaseAdminClient>,
  table: string,
  column: string,
  value: string,
): Promise<number> {
  try {
    const { count } = await untyped(sb, table).select('id', { count: 'exact', head: true }).eq(column, value);
    return typeof count === 'number' ? count : 0;
  } catch {
    return 0;
  }
}

export async function getStoreDeletionImpact(storeId: string): Promise<StoreDeletionImpact | null> {
  const sb = createSupabaseAdminClient();
  const { data: store } = await sb
    .from('stores')
    .select('id, name, slug, status, logo_url, banner_url')
    .eq('id', storeId)
    .maybeSingle();

  if (!store) return null;

  const [
    { data: ownerLinks },
    products,
    categories,
    customers,
    orders,
    invoices,
    { data: paymentsRows },
    { data: activeSub },
    { data: pendingOrders },
    { data: pendingRefunds },
    { data: creditRows },
    { data: supplierInvRows },
    { data: storageRows },
  ] = await Promise.all([
    sb.from('store_owners').select('profile_id, role, is_active, profiles(full_name)').eq('store_id', storeId),
    countTable(sb, 'products', 'store_id', storeId),
    countTable(sb, 'categories', 'store_id', storeId),
    countTable(sb, 'customers', 'store_id', storeId),
    countTable(sb, 'orders', 'store_id', storeId),
    countTable(sb, 'invoices', 'store_id', storeId),
    sb.from('payments').select('id', { count: 'exact', head: true }).eq('store_id', storeId),
    sb
      .from('subscriptions')
      .select('status, subscription_plans(name)')
      .eq('store_id', storeId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    sb
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('store_id', storeId)
      .in('payment_status', ['PENDING', 'CASH_PENDING', 'PROCESSING']),
    sb
      .from('refund_requests')
      .select('id', { count: 'exact', head: true })
      .eq('store_id', storeId)
      .eq('status', 'pending'),
    untyped(sb, 'credit_ledger').select('delta_paise').eq('store_id', storeId),
    untyped(sb, 'supplier_invoices').select('id, status').eq('store_id', storeId).neq('status', 'paid'),
    sb.from('storage_uploads').select('bucket_id, object_path, size_bytes').eq('store_id', storeId),
  ]);

  const owners: StoreOwnerSummary[] = [];
  for (const link of ownerLinks ?? []) {
    const pid = link.profile_id as string;
    const prof = Array.isArray(link.profiles) ? link.profiles[0] : link.profiles;
    const [{ data: otherLinks }, { data: adminRow }, authRes] = await Promise.all([
      sb.from('store_owners').select('store_id, stores(name)').eq('profile_id', pid).neq('store_id', storeId),
      sb.from('platform_admins').select('profile_id').eq('profile_id', pid).maybeSingle(),
      sb.auth.admin.getUserById(pid).catch(() => ({ data: { user: null } })),
    ]);
    const otherNames = (otherLinks ?? [])
      .map((ol) => {
        const s = Array.isArray(ol.stores) ? ol.stores[0] : ol.stores;
        return (s as { name?: string } | null)?.name ?? 'Store';
      })
      .filter(Boolean);

    owners.push({
      profileId: pid,
      fullName: (prof as { full_name?: string } | null)?.full_name ?? 'Unnamed',
      email: authRes?.data?.user?.email ?? null,
      role: link.role as string,
      isActive: Boolean(link.is_active),
      otherStoreCount: otherNames.length,
      otherStoreNames: otherNames,
      isPlatformAdmin: Boolean(adminRow),
    });
  }

  const sharedOwners = owners.filter((o) => o.otherStoreCount > 0);
  const sharedOwnerWarning =
    sharedOwners.length > 0
      ? `${sharedOwners.map((o) => o.fullName).join(', ')} also manage(s) other stores. Shared owner accounts and unrelated stores will NOT be deleted.`
      : null;

  const storageList = (storageRows ?? []) as { bucket_id: string; object_path: string; size_bytes: number | null }[];
  const storageBytes = storageList.reduce((acc, r) => acc + Number(r.size_bytes ?? 0), 0);

  const blockers: DeletionBlocker[] = [];
  const pendingOrderCount = (pendingOrders as unknown as { count?: number } | null)?.count ?? 0;
  // Note: supabase count is on the response object, let's query accurately if needed
  void pendingOrderCount;

  const [{ count: pendOrdCnt }, { count: pendRefCnt }] = await Promise.all([
    sb
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('store_id', storeId)
      .in('payment_status', ['PENDING', 'CASH_PENDING', 'PROCESSING']),
    sb
      .from('refund_requests')
      .select('id', { count: 'exact', head: true })
      .eq('store_id', storeId)
      .eq('status', 'pending'),
  ]);

  if ((pendOrdCnt ?? 0) > 0) {
    blockers.push({
      code: 'pending_orders',
      message: 'Unsettled or pending orders must be completed, settled, or cancelled before permanent deletion.',
      count: pendOrdCnt ?? 0,
    });
  }
  if ((pendRefCnt ?? 0) > 0) {
    blockers.push({
      code: 'pending_refunds',
      message: 'Pending refund requests must be resolved before permanent deletion.',
      count: pendRefCnt ?? 0,
    });
  }
  const creditNet = ((creditRows?.data ?? []) as { delta_paise?: number }[]).reduce(
    (s, r) => s + Number(r.delta_paise ?? 0),
    0,
  );
  if (creditNet > 0) {
    blockers.push({
      code: 'outstanding_credit',
      message: 'Outstanding customer credit balances exist and should be settled before deletion.',
      count: 1,
    });
  }
  const unpaidSuppliers = (supplierInvRows?.data ?? []) as unknown[];
  if (unpaidSuppliers.length > 0) {
    blockers.push({
      code: 'supplier_liabilities',
      message: 'Unpaid supplier invoices exist and must be settled before deletion.',
      count: unpaidSuppliers.length,
    });
  }

  const planObj = activeSub
    ? Array.isArray(activeSub.subscription_plans)
      ? activeSub.subscription_plans[0]
      : activeSub.subscription_plans
    : null;

  const paymentCount = (paymentsRows as unknown as { count?: number } | null)?.count ?? 0;
  const staffCount = owners.length;
  const estimatedTotalRecords = products + categories + staffCount + customers + orders + invoices + storageList.length + 5;

  return {
    storeId: store.id as string,
    storeName: store.name as string,
    storeSlug: store.slug as string,
    storeStatus: store.status as string,
    owners,
    counts: {
      products,
      categories,
      staff: staffCount,
      customers,
      orders,
      invoices,
      storageFiles: storageList.length + (parseSupabaseStorageUrl(store.logo_url as string | null) ? 1 : 0) + (parseSupabaseStorageUrl(store.banner_url as string | null) ? 1 : 0),
      storageBytes,
      estimatedTotalRecords,
    },
    subscription: activeSub
      ? {
          planName: (planObj as { name?: string } | null)?.name ?? 'Active Plan',
          status: activeSub.status as string,
        }
      : null,
    sharedOwnerWarning,
    sharedStorageFiles: 0,
    legalRetentionCount: invoices + paymentCount,
    blockers,
  };
}

async function deleteWhereStoreId(
  sb: ReturnType<typeof createSupabaseAdminClient>,
  table: string,
  storeId: string,
): Promise<number> {
  try {
    const { data } = await untyped(sb, table).delete().eq('store_id', storeId).select('id');
    return Array.isArray(data) ? data.length : 0;
  } catch {
    return 0;
  }
}

async function deleteWhereIn(
  sb: ReturnType<typeof createSupabaseAdminClient>,
  table: string,
  column: string,
  ids: string[],
): Promise<number> {
  if (ids.length === 0) return 0;
  let total = 0;
  for (let i = 0; i < ids.length; i += 200) {
    const chunk = ids.slice(i, i + 200);
    try {
      const { data } = await untyped(sb, table).delete().in(column, chunk).select('id');
      total += Array.isArray(data) ? data.length : 0;
    } catch {
      // Table may not have 'id' column or may have no matching rows
      try {
        await untyped(sb, table).delete().in(column, chunk);
      } catch {
        // Ignore if table has different schema
      }
    }
  }
  return total;
}

export async function executePermanentStoreDeletion(params: {
  storeId: string;
  scope: StoreDeletionScope;
  confirmationText: string;
  adminUserId: string;
  adminEmail: string;
  adminPassword: string;
  overrideFinancialBlockers?: boolean;
}): Promise<StoreDeletionResult> {
  const stages: DeletionStageResult[] = [];
  const sb = createSupabaseAdminClient();

  // Stage 1: Validate permissions & reauthentication
  const passwordOk = await verifySuperAdminPassword(params.adminEmail, params.adminPassword);
  if (!passwordOk) {
    stages.push({ stage: 'Validating permissions', status: 'failed', detail: 'Super Admin password verification failed.' });
    return { ok: false, message: 'Super Admin reauthentication failed. Please enter your valid password.', stages };
  }
  const impact = await getStoreDeletionImpact(params.storeId);
  if (!impact) {
    stages.push({ stage: 'Validating permissions', status: 'failed', detail: 'Target store not found.' });
    return { ok: false, message: 'Store not found or already deleted.', stages };
  }
  if (params.confirmationText.trim() !== impact.storeName.trim()) {
    stages.push({ stage: 'Validating permissions', status: 'failed', detail: 'Store name confirmation did not match.' });
    return { ok: false, message: `Type the exact store name "${impact.storeName}" to confirm.`, stages };
  }
  stages.push({ stage: 'Validating permissions', status: 'completed' });

  // Stage 2: Checking dependencies
  stages.push({
    stage: 'Checking dependencies',
    status: 'completed',
    detail: `${impact.owners.length} linked account(s), ${impact.counts.products} product(s), ${impact.counts.orders} order(s).`,
  });

  // Stage 3: Checking financial obligations
  if (impact.blockers.length > 0 && !params.overrideFinancialBlockers) {
    stages.push({
      stage: 'Checking financial obligations',
      status: 'failed',
      detail: impact.blockers.map((b) => `${b.message} (${b.count})`).join(' '),
    });
    return {
      ok: false,
      message: impact.blockers[0]!.message,
      stages,
    };
  }
  stages.push({ stage: 'Checking financial obligations', status: 'completed' });

  // Stage 4: Revoking store access & archiving legally required financial summary
  try {
    await sb.from('stores').update({ status: 'suspended' }).eq('id', params.storeId);
    await sb.from('qr_codes').update({ is_active: false }).eq('store_id', params.storeId);
    await sb.from('store_owners').update({ is_active: false }).eq('store_id', params.storeId);

    if (impact.legalRetentionCount > 0) {
      const [{ data: invArchive }, { data: payArchive }] = await Promise.all([
        sb
          .from('invoices')
          .select('invoice_number, invoice_date, taxable_paise, tax_paise, total_paise, seller_gstin')
          .eq('store_id', params.storeId),
        sb.from('payments').select('id, amount_paise, provider, status, created_at').eq('store_id', params.storeId),
      ]);
      await sb.from('platform_settings').upsert(
        {
          key: `legal_retention_archive_store_${params.storeId}`,
          value: {
            archivedAt: new Date().toISOString(),
            storeId: params.storeId,
            storeName: impact.storeName,
            storeSlug: impact.storeSlug,
            invoices: invArchive ?? [],
            payments: payArchive ?? [],
          } as unknown as Json,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'key' },
      );
    }
    stages.push({ stage: 'Revoking store access', status: 'completed' });
  } catch (err) {
    stages.push({
      stage: 'Revoking store access',
      status: 'failed',
      detail: err instanceof Error ? err.message : 'Could not revoke store access.',
    });
    return { ok: false, message: 'Failed while revoking store access. Safe to retry.', stages };
  }

  // Collect storage paths before removing DB records
  const storageObjectsToRemove: { bucket: string; path: string; bytes: number }[] = [];
  const [{ data: storeRow }, { data: uploadRows }, { data: prodImgRows }, { data: catRows }, { data: brandRows }] =
    await Promise.all([
      sb.from('stores').select('logo_url, banner_url').eq('id', params.storeId).maybeSingle(),
      sb.from('storage_uploads').select('bucket_id, object_path, size_bytes').eq('store_id', params.storeId),
      sb.from('product_images').select('storage_path, storage_bucket, public_url').eq('store_id', params.storeId),
      sb.from('categories').select('image_url').eq('store_id', params.storeId),
      sb.from('brands').select('logo_url').eq('store_id', params.storeId),
    ]);

  for (const r of uploadRows ?? []) {
    if (MANAGED_BUCKETS.has(r.bucket_id as string) && r.object_path) {
      storageObjectsToRemove.push({
        bucket: r.bucket_id as string,
        path: r.object_path as string,
        bytes: Number(r.size_bytes ?? 0),
      });
    }
  }
  for (const img of prodImgRows ?? []) {
    const parsed = parseSupabaseStorageUrl(img.public_url as string | null);
    if (parsed) {
      storageObjectsToRemove.push({ ...parsed, bytes: 0 });
    } else if (img.storage_bucket && img.storage_path && MANAGED_BUCKETS.has(img.storage_bucket as string)) {
      storageObjectsToRemove.push({ bucket: img.storage_bucket as string, path: img.storage_path as string, bytes: 0 });
    }
  }
  for (const u of [
    storeRow?.logo_url as string | null,
    storeRow?.banner_url as string | null,
    ...(catRows ?? []).map((c) => c.image_url as string | null),
    ...(brandRows ?? []).map((b) => b.logo_url as string | null),
  ]) {
    const parsed = parseSupabaseStorageUrl(u);
    if (parsed) storageObjectsToRemove.push({ ...parsed, bytes: 0 });
  }

  // Stage 5: Removing operational records in FK-safe order
  let removedDbRecords = 0;
  try {
    const [{ data: orderRows }, { data: prodRows }, { data: poRows }, { data: billRows }, { data: quoteRows }, { data: cartRows }, { data: refReqRows }] =
      await Promise.all([
        sb.from('orders').select('id').eq('store_id', params.storeId),
        sb.from('products').select('id').eq('store_id', params.storeId),
        sb.from('purchase_orders').select('id').eq('store_id', params.storeId),
        sb.from('pos_bills').select('id').eq('store_id', params.storeId),
        sb.from('quotations').select('id').eq('store_id', params.storeId),
        sb.from('carts').select('id').eq('store_id', params.storeId),
        sb.from('refund_requests').select('id').eq('store_id', params.storeId),
      ]);

    const orderIds = (orderRows ?? []).map((r) => r.id as string);
    const productIds = (prodRows ?? []).map((r) => r.id as string);
    const poIds = (poRows ?? []).map((r) => r.id as string);
    const billIds = (billRows ?? []).map((r) => r.id as string);
    const quoteIds = (quoteRows ?? []).map((r) => r.id as string);
    const cartIds = (cartRows ?? []).map((r) => r.id as string);
    const refReqIds = (refReqRows ?? []).map((r) => r.id as string);

    // Child tables by parent IDs
    removedDbRecords += await deleteWhereIn(sb, 'refund_request_items', 'refund_request_id', refReqIds);
    removedDbRecords += await deleteWhereIn(sb, 'refund_request_photos', 'refund_request_id', refReqIds);
    removedDbRecords += await deleteWhereStoreId(sb, 'refund_requests', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'refund_items', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'refunds', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'payment_events', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'payment_initialisation_attempts', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'payment_initialisations', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'payments', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'cash_confirmations', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'cash_movements', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'cash_reconciliations', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'late_payments', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'deliveries', params.storeId);
    removedDbRecords += await deleteWhereIn(sb, 'order_status_history', 'order_id', orderIds);
    removedDbRecords += await deleteWhereIn(sb, 'order_items', 'order_id', orderIds);
    removedDbRecords += await deleteWhereStoreId(sb, 'invoices', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'qr_order_attributions', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'orders', params.storeId);

    removedDbRecords += await deleteWhereIn(sb, 'pos_bill_items', 'bill_id', billIds);
    removedDbRecords += await deleteWhereStoreId(sb, 'pos_bills', params.storeId);
    removedDbRecords += await deleteWhereIn(sb, 'quotation_items', 'quotation_id', quoteIds);
    removedDbRecords += await deleteWhereStoreId(sb, 'quotations', params.storeId);
    removedDbRecords += await deleteWhereIn(sb, 'cart_items', 'cart_id', cartIds);
    removedDbRecords += await deleteWhereStoreId(sb, 'carts', params.storeId);

    for (const t of [
      'guest_checkout_requests',
      'guest_compare_items',
      'guest_wishlist_items',
      'wishlist_items',
      'wishlists',
      'house_project_items',
      'house_project_rooms',
      'house_projects',
      'project_items',
      'project_rooms',
      'projects',
      'credit_ledger',
      'customers',
      'coupon_redemptions',
      'coupons',
      'discounts',
      'expenses',
      'goods_receipt_items',
      'goods_receipts',
      'supplier_payments',
      'supplier_invoices',
      'supplier_products',
    ]) {
      removedDbRecords += await deleteWhereStoreId(sb, t, params.storeId);
    }
    removedDbRecords += await deleteWhereIn(sb, 'purchase_order_items', 'purchase_order_id', poIds);
    removedDbRecords += await deleteWhereStoreId(sb, 'purchase_orders', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'suppliers', params.storeId);

    // Catalogue & inventory
    removedDbRecords += await deleteWhereStoreId(sb, 'inventory_reservations', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'inventory_batches', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'stock_movements', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'damaged_stock', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'inventory', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'variant_price_history', params.storeId);
    removedDbRecords += await deleteWhereIn(sb, 'product_specifications', 'product_id', productIds);
    removedDbRecords += await deleteWhereStoreId(sb, 'product_images', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'product_variants', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'products', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'subcategories', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'categories', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'brands', params.storeId);
    removedDbRecords += await deleteWhereStoreId(sb, 'product_import_batches', params.storeId);

    // Storefront, QR, Subscriptions, Config
    for (const t of [
      'ai_visualizer_sessions',
      'ai_visualizer_store_settings',
      'guest_room_photos',
      'guest_sessions',
      'qr_scan_logs',
      'qr_entry_events',
      'qr_analytics_settings',
      'qr_codes',
      'support_messages',
      'support_tickets',
      'notifications',
      'storage_uploads',
      'store_counters',
      'store_member_permissions',
      'store_owners',
      'store_settings',
      'store_appearance_history',
      'store_appearance_configs',
      'store_addons',
      'subscription_history',
      'subscription_payments',
      'capacity_requests',
      'subscriptions',
      'account_provisioning_events',
      'account_provisioning_requests',
      'store_onboardings',
    ]) {
      removedDbRecords += await deleteWhereStoreId(sb, t, params.storeId);
    }

    const { error: storeDelErr } = await sb.from('stores').delete().eq('id', params.storeId);
    if (storeDelErr) {
      throw new Error(`Could not delete store record: ${storeDelErr.message}`);
    }
    removedDbRecords += 1;
    stages.push({
      stage: 'Removing operational records',
      status: 'completed',
      detail: `${removedDbRecords} database record(s) removed.`,
    });
  } catch (err) {
    stages.push({
      stage: 'Removing operational records',
      status: 'failed',
      detail: err instanceof Error ? err.message : 'Database cleanup failed.',
    });
    return {
      ok: false,
      message: `Database cleanup stopped: ${err instanceof Error ? err.message : 'unknown error'}. The store remains suspended and can be retried.`,
      stages,
    };
  }

  // Stage 6: Removing store-specific storage files (excluding any shared references)
  let removedFiles = 0;
  let releasedBytes = 0;
  const byBucket = new Map<string, string[]>();
  const seen = new Set<string>();
  for (const obj of storageObjectsToRemove) {
    const k = `${obj.bucket}:${obj.path}`;
    if (seen.has(k)) continue;
    seen.add(k);
    // Safety check: ensure no other store references this object_path in storage_uploads
    const { count: sharedCount } = await sb
      .from('storage_uploads')
      .select('id', { count: 'exact', head: true })
      .eq('bucket_id', obj.bucket)
      .eq('object_path', obj.path);
    if ((sharedCount ?? 0) > 0) continue;

    const list = byBucket.get(obj.bucket) ?? [];
    list.push(obj.path);
    byBucket.set(obj.bucket, list);
    releasedBytes += obj.bytes;
  }

  for (const [bucket, paths] of byBucket.entries()) {
    for (let i = 0; i < paths.length; i += 100) {
      const chunk = paths.slice(i, i + 100);
      const { data: removed } = await sb.storage.from(bucket).remove(chunk);
      removedFiles += Array.isArray(removed) ? removed.length : chunk.length;
    }
  }
  stages.push({
    stage: 'Removing store-specific files',
    status: 'completed',
    detail: `${removedFiles} storage file(s) removed.`,
  });

  // Stage 7: Removing eligible authentication accounts
  const deletedOwners: string[] = [];
  if (params.scope === 'store_and_owner') {
    for (const owner of impact.owners) {
      if (owner.isPlatformAdmin || owner.otherStoreCount > 0) continue;
      // Re-verify no remaining memberships exist in DB
      const { count: remCount } = await sb
        .from('store_owners')
        .select('store_id', { count: 'exact', head: true })
        .eq('profile_id', owner.profileId);
      if ((remCount ?? 0) > 0) continue;

      await sb.from('profiles').delete().eq('id', owner.profileId);
      const { error: authErr } = await sb.auth.admin.deleteUser(owner.profileId);
      if (!authErr) {
        deletedOwners.push(owner.email ?? owner.fullName);
      }
    }
    stages.push({
      stage: 'Removing eligible authentication accounts',
      status: 'completed',
      detail: deletedOwners.length > 0 ? `Deleted ${deletedOwners.join(', ')}` : 'No exclusive accounts to delete.',
    });
  } else {
    stages.push({
      stage: 'Removing eligible authentication accounts',
      status: 'skipped',
      detail: 'Store-only deletion selected; owner accounts retained.',
    });
  }

  // Stage 8: Invalidating storefront caches & writing minimal audit log
  await sb.from('audit_logs').insert({
    action: 'permanent_store_deletion',
    actor_id: params.adminUserId,
    actor_type: 'platform_admin',
    entity_type: 'store',
    entity_id: params.storeId,
    after_state: {
      storeName: impact.storeName,
      storeSlug: impact.storeSlug,
      scope: params.scope,
      deletedOwners,
      removedProducts: impact.counts.products,
      removedCategories: impact.counts.categories,
      removedDbRecords,
      removedFiles,
      retainedLegalRecords: impact.legalRetentionCount,
      timestamp: new Date().toISOString(),
    } as unknown as Json,
  });

  revalidatePath(`/store/${impact.storeSlug}`);
  revalidatePath('/admin');
  revalidatePath('/admin/stores');
  revalidatePath('/admin/owners');
  revalidatePath('/admin/analytics');
  stages.push({ stage: 'Invalidating storefront caches', status: 'completed' });

  // Stage 9: Verify complete cleanup
  const { data: verifyStore } = await sb.from('stores').select('id').eq('id', params.storeId).maybeSingle();
  stages.push({
    stage: 'Verifying complete cleanup',
    status: verifyStore ? 'failed' : 'completed',
    detail: verifyStore ? 'Store row still exists.' : 'Verified store permanently removed.',
  });

  return {
    ok: !verifyStore,
    message: verifyStore
      ? 'Cleanup verification failed: store record still exists.'
      : `Store "${impact.storeName}" has been permanently deleted.`,
    stages,
    summary: {
      deletedStoreName: impact.storeName,
      deletedStoreId: impact.storeId,
      deletedOwners,
      removedProducts: impact.counts.products,
      removedCategories: impact.counts.categories,
      removedDatabaseRecords: removedDbRecords,
      removedStorageFiles: removedFiles,
      releasedStorageBytes: releasedBytes,
      removedMemberships: impact.owners.length,
      retainedLegalRecords: impact.legalRetentionCount,
    },
  };
}

export async function getOwnerDeletionImpact(profileId: string): Promise<OwnerDeletionImpact | null> {
  const sb = createSupabaseAdminClient();
  const [{ data: profile }, { data: adminRow }, { data: links }, { data: allProfiles }, authRes] = await Promise.all([
    sb.from('profiles').select('id, full_name').eq('id', profileId).maybeSingle(),
    sb.from('platform_admins').select('profile_id').eq('profile_id', profileId).maybeSingle(),
    sb.from('store_owners').select('store_id, role, is_active, stores(id, name, slug, status)').eq('profile_id', profileId),
    sb.from('profiles').select('id, full_name').neq('id', profileId).limit(100),
    sb.auth.admin.getUserById(profileId).catch(() => ({ data: { user: null } })),
  ]);

  if (!profile) return null;

  const stores: OwnerStoreSummary[] = await Promise.all(
    (links ?? []).map(async (l) => {
      const s = Array.isArray(l.stores) ? l.stores[0] : l.stores;
      const storeObj = s as { id?: string; name?: string; slug?: string; status?: string } | null;
      const sid = (storeObj?.id ?? l.store_id) as string;
      const [productCount, orderCount, invoiceCount] = await Promise.all([
        countTable(sb, 'products', 'store_id', sid),
        countTable(sb, 'orders', 'store_id', sid),
        countTable(sb, 'invoices', 'store_id', sid),
      ]);
      return {
        storeId: sid,
        storeName: storeObj?.name ?? 'Store',
        storeSlug: storeObj?.slug ?? '',
        role: l.role as string,
        status: storeObj?.status ?? 'active',
        isActive: Boolean(l.is_active),
        productCount,
        orderCount,
        invoiceCount,
      };
    }),
  );

  const eligibleTransferOwners: { profileId: string; fullName: string; email: string | null }[] = [];
  for (const p of (allProfiles ?? []).slice(0, 30)) {
    const pid = p.id as string;
    const { data: pa } = await sb.from('platform_admins').select('profile_id').eq('profile_id', pid).maybeSingle();
    if (pa) continue;
    eligibleTransferOwners.push({
      profileId: pid,
      fullName: (p.full_name as string | null) ?? 'Unnamed',
      email: null,
    });
  }

  return {
    profileId,
    fullName: (profile.full_name as string | null) ?? 'Unnamed Owner',
    email: authRes?.data?.user?.email ?? null,
    isPlatformAdmin: Boolean(adminRow),
    stores,
    eligibleTransferOwners,
  };
}

export async function executePermanentOwnerDeletion(params: {
  profileId: string;
  scope: OwnerDeletionScope;
  selectedStoreIds: string[];
  transferToOwnerId?: string;
  confirmationText: string;
  adminUserId: string;
  adminEmail: string;
  adminPassword: string;
  overrideFinancialBlockers?: boolean;
}): Promise<OwnerDeletionResult> {
  const stages: DeletionStageResult[] = [];
  const sb = createSupabaseAdminClient();

  const passwordOk = await verifySuperAdminPassword(params.adminEmail, params.adminPassword);
  if (!passwordOk) {
    stages.push({ stage: 'Validating permissions', status: 'failed', detail: 'Super Admin password verification failed.' });
    return { ok: false, message: 'Super Admin reauthentication failed.', stages };
  }

  const impact = await getOwnerDeletionImpact(params.profileId);
  if (!impact) {
    return { ok: false, message: 'Owner profile not found.', stages };
  }
  if (impact.isPlatformAdmin) {
    return { ok: false, message: 'Platform Super Admin accounts cannot be deleted here.', stages };
  }

  const expectedConfirm = impact.email || impact.fullName;
  if (params.confirmationText.trim() !== expectedConfirm.trim()) {
    return { ok: false, message: `Type "${expectedConfirm}" to confirm permanent owner deletion.`, stages };
  }
  stages.push({ stage: 'Validating permissions', status: 'completed' });

  const deletedStores: string[] = [];
  let transferredStores = 0;
  let removedDatabaseRecords = 0;
  let removedStorageFiles = 0;

  if (params.scope === 'owner_only') {
    const activeStores = impact.stores.filter((s) => s.status === 'active');
    if (activeStores.length > 0 && !params.transferToOwnerId) {
      return {
        ok: false,
        message: 'Ownership transfer to another valid owner is required before deleting an account responsible for an active store.',
        stages,
      };
    }
    if (params.transferToOwnerId) {
      for (const s of impact.stores) {
        await sb.from('store_owners').upsert(
          {
            store_id: s.storeId,
            profile_id: params.transferToOwnerId,
            role: 'owner',
            is_active: true,
          },
          { onConflict: 'store_id,profile_id' },
        );
        transferredStores += 1;
      }
    }
    stages.push({ stage: 'Transferring store ownership', status: 'completed', detail: `${transferredStores} store(s) transferred.` });
  } else {
    for (const storeId of params.selectedStoreIds) {
      const storeMeta = impact.stores.find((s) => s.storeId === storeId);
      if (!storeMeta) continue;
      const res = await executePermanentStoreDeletion({
        storeId,
        scope: 'store_only',
        confirmationText: storeMeta.storeName,
        adminUserId: params.adminUserId,
        adminEmail: params.adminEmail,
        adminPassword: params.adminPassword,
        overrideFinancialBlockers: params.overrideFinancialBlockers,
      });
      if (!res.ok) {
        return {
          ok: false,
          message: `Failed deleting store "${storeMeta.storeName}": ${res.message}`,
          stages: [...stages, ...res.stages],
        };
      }
      deletedStores.push(storeMeta.storeName);
      removedDatabaseRecords += res.summary?.removedDatabaseRecords ?? 0;
      removedStorageFiles += res.summary?.removedStorageFiles ?? 0;
    }
    stages.push({ stage: 'Removing selected stores', status: 'completed', detail: `${deletedStores.length} store(s) deleted.` });
  }

  // Remove remaining memberships and owner account
  await sb.from('store_member_permissions').delete().eq('profile_id', params.profileId);
  await sb.from('store_owners').delete().eq('profile_id', params.profileId);
  await sb.from('profiles').delete().eq('id', params.profileId);
  const { error: authDelErr } = await sb.auth.admin.deleteUser(params.profileId);
  if (authDelErr) {
    stages.push({ stage: 'Removing authentication account', status: 'failed', detail: authDelErr.message });
    return { ok: false, message: `Profile removed but auth cleanup failed: ${authDelErr.message}`, stages };
  }
  stages.push({ stage: 'Removing authentication account', status: 'completed' });

  await sb.from('audit_logs').insert({
    action: 'permanent_owner_deletion',
    actor_id: params.adminUserId,
    actor_type: 'platform_admin',
    entity_type: 'owner',
    entity_id: params.profileId,
    after_state: {
      ownerName: impact.fullName,
      ownerEmail: impact.email,
      scope: params.scope,
      deletedStores,
      transferredStores,
      timestamp: new Date().toISOString(),
    } as unknown as Json,
  });

  revalidatePath('/admin');
  revalidatePath('/admin/owners');
  revalidatePath('/admin/stores');

  return {
    ok: true,
    message: `Owner "${impact.fullName}" has been permanently deleted.`,
    stages,
    summary: {
      deletedOwnerName: impact.fullName,
      deletedOwnerEmail: impact.email,
      deletedStores,
      transferredStores,
      removedDatabaseRecords,
      removedStorageFiles,
    },
  };
}
