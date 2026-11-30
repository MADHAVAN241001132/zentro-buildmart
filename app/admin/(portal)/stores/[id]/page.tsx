import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/owner/page-header';
import { ConfirmSubmit } from '@/components/owner/confirm-submit';
import { StatusBadge } from '@/components/ui/status-badge';
import { buttonClass } from '@/components/ui/button';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { updateStoreAction, updateStoreBrandingAction, setStoreStatusAction, ensureShowroomQrAction } from '../actions';
import { StoreBrandingManager } from '@/components/admin/store-branding-manager';
import { StoreSubscriptionManager, type PlanCandidate } from '@/components/admin/store-subscription-manager';
import { StoreAddonsManager } from '@/components/admin/store-addons-manager';
import { getPlanExtendedConfig, getStoreEntitlementSnapshot, listStoreSubscriptionHistory } from '@/lib/services/addons-and-limits';
import { getStoreAppearance, getStoreAppearanceHistory, listGlobalTemplates } from '@/lib/services/storefront-appearance';
import { istDate } from '@/lib/entitlements/rules';
import { StoreForm } from '../store-form';
import { StorefrontStudioEditor } from '@/components/studio/storefront-studio-editor';
import { PermanentStoreDeletePanel } from '@/components/admin/permanent-store-delete-panel';
import {
  adminDiscardStoreAppearanceDraftAction,
  adminPublishStoreAppearanceAction,
  adminResetStoreAppearanceAction,
  adminRestoreStoreAppearanceVersionAction,
  adminSaveStoreAppearanceDraftAction,
  adminToggleOwnerCustomizationAction,
} from './appearance-actions';

export const dynamic = 'force-dynamic';

export default async function StoreDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  const { id } = await params;
  const { notice } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createSupabaseServerClient();
  const { data: store } = await supabase.from('stores').select('*').eq('id', id).maybeSingle();
  if (!store) notFound();

  const [{ data: owners }, { data: qr }, { data: settings }, { data: planRows }, snapshot, history, appearance, templates, appearanceHistory] = await Promise.all([
    supabase.from('store_owners').select('profile_id, role, is_active, profiles(full_name, phone)').eq('store_id', id),
    supabase.from('qr_codes').select('id, public_url, is_active').eq('store_id', id).eq('target_type', 'showroom'),
    supabase.from('store_settings').select('opening_hours').eq('store_id', id).maybeSingle(),
    supabase.from('subscription_plans').select('id, code, name, billing_interval, price_paise, max_products, products_unlimited, max_users, users_unlimited, features').eq('is_active', true).order('price_paise'),
    getStoreEntitlementSnapshot(id),
    listStoreSubscriptionHistory(id),
    getStoreAppearance(id),
    listGlobalTemplates(),
    getStoreAppearanceHistory(id),
  ]);

  const plans: PlanCandidate[] = await Promise.all(
    (planRows ?? []).map(async (p) => {
      const ext = await getPlanExtendedConfig({
        id: p.id as string,
        code: p.code as string,
        billing_interval: p.billing_interval as string,
        price_paise: Number(p.price_paise ?? 0),
        max_products: (p.max_products as number | null) ?? null,
        max_users: (p.max_users as number | null) ?? null,
      });
      return {
        id: p.id as string,
        code: p.code as string,
        name: p.name as string,
        monthlyPricePaise: ext.monthlyPricePaise ?? Number(p.price_paise ?? 0),
        yearlyPricePaise: ext.yearlyPricePaise ?? Number(p.price_paise ?? 0) * 10,
        maxProducts: (p.max_products as number | null) ?? null,
        productsUnlimited: Boolean(p.products_unlimited),
        maxUsers: (p.max_users as number | null) ?? null,
        usersUnlimited: Boolean(p.users_unlimited),
        features: (p.features as Record<string, unknown> | null) ?? {},
      };
    }),
  );
  const productsUsed = snapshot?.resources.find((r) => r.definition.key === 'products')?.used ?? 0;
  const staffUsed = snapshot?.resources.find((r) => r.definition.key === 'staff_accounts')?.used ?? 0;
  const storageUsed = snapshot?.resources.find((r) => r.definition.key === 'storage_mb')?.used ?? 0;
  const todayIst = istDate();

  const status = store.status as string;
  const hasQr = (qr ?? []).some((q) => q.is_active);
  const openingHours = (settings?.opening_hours as Record<string, unknown> | null) ?? {};
  const tagline = typeof openingHours.tagline === 'string' ? openingHours.tagline : '';

  return (
    <div className="grid gap-8">
      <PageHeader
        eyebrow="Store"
        title={store.name as string}
        description={`/store/${store.slug as string}`}
        actions={<StatusBadge status={status.toUpperCase()} />}
      />

      {notice === 'qr-missing' ? (
        <p className="rounded-control bg-warning/10 px-3 py-2 text-sm text-warning">The store was created but its showroom QR could not be generated. Use the button below to retry.</p>
      ) : null}

      <section className="grid gap-3 rounded-card border border-line bg-card p-5">
        <h2 className="font-display text-xl text-burgundy">Lifecycle</h2>
        <p className="text-sm text-ink-muted">
          Activation requires an active showroom QR code. {hasQr ? 'The showroom QR is in place.' : 'No active showroom QR exists yet.'}
        </p>
        <div className="flex flex-wrap gap-2">
          {!hasQr ? (
            <form action={ensureShowroomQrAction}>
              <input type="hidden" name="id" value={id} />
              <button type="submit" className={buttonClass('secondary')}>Generate showroom QR</button>
            </form>
          ) : null}
          {status !== 'active' ? (
            <form action={setStoreStatusAction}>
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="status" value="active" />
              <button type="submit" className={buttonClass('primary')} disabled={!hasQr}>Activate store</button>
            </form>
          ) : null}
          {status === 'active' ? (
            <form action={setStoreStatusAction}>
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="status" value="suspended" />
              <ConfirmSubmit message="Suspend this store? Customers will no longer see its catalogue.">Suspend store</ConfirmSubmit>
            </form>
          ) : null}
          {status !== 'archived' ? (
            <form action={setStoreStatusAction}>
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="status" value="archived" />
              <ConfirmSubmit variant="danger" message="Archive this store? This hides it from the platform.">Archive</ConfirmSubmit>
            </form>
          ) : null}
        </div>
      </section>

      <section className="grid gap-3">
        <h2 className="font-display text-2xl text-burgundy">Store branding</h2>
        <StoreBrandingManager
          storeId={id}
          storeSlug={store.slug as string}
          currentName={store.name as string}
          currentLogoUrl={(store.logo_url as string | null) ?? null}
          currentBannerUrl={(store.banner_url as string | null) ?? null}
          currentTagline={tagline}
          currentDescription={(store.business_description as string | null) ?? ''}
          action={updateStoreBrandingAction.bind(null, id)}
        />
      </section>

      <section id="storefront-appearance" className="grid gap-3">
        <h2 className="font-display text-2xl text-burgundy">Storefront Appearance</h2>
        <StorefrontStudioEditor
          mode="admin"
          storeId={id}
          storeSlug={store.slug as string}
          storeName={store.name as string}
          storeLogoUrl={(store.logo_url as string | null) ?? null}
          initialAppearance={appearance}
          templates={templates}
          history={appearanceHistory}
          onSaveDraft={adminSaveStoreAppearanceDraftAction.bind(null, id)}
          onPublish={adminPublishStoreAppearanceAction.bind(null, id)}
          onDiscard={adminDiscardStoreAppearanceDraftAction.bind(null, id)}
          onRestoreVersion={adminRestoreStoreAppearanceVersionAction.bind(null, id)}
          onResetDefault={adminResetStoreAppearanceAction.bind(null, id)}
          onToggleOwnerAllowed={adminToggleOwnerCustomizationAction.bind(null, id)}
        />
      </section>

      <section className="grid gap-3">
        <h2 className="font-display text-2xl text-burgundy">Details</h2>
        <StoreForm
          action={updateStoreAction.bind(null, id)}
          showLegal
          defaults={{
            legalName: (store.legal_name as string | null) ?? '',
            businessCategory: (store.business_category as string | null) ?? '',
            businessDescription: (store.business_description as string | null) ?? '',
            billingAddress: (store.billing_address as string | null) ?? '',
            gstRegistration: (store.gst_registration as string) ?? 'unregistered',
            pricesIncludeGst: store.prices_include_gst === true,
            name: store.name as string,
            slug: store.slug as string,
            status,
            gstin: (store.gstin as string | null) ?? '',
            addressLine: (store.address_line as string | null) ?? '',
            city: (store.city as string | null) ?? '',
            state: (store.state as string | null) ?? '',
            pincode: (store.pincode as string | null) ?? '',
            phone: (store.phone as string | null) ?? '',
            email: (store.email as string | null) ?? '',
            brandColour: store.brand_colour as string,
          }}
          submitLabel="Save store"
        />
      </section>

      <section className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl text-burgundy">Owners</h2>
          <Link href="/admin/owners" className="text-sm text-burgundy underline">Manage owner accounts</Link>
        </div>
        {!owners || owners.length === 0 ? (
          <p className="text-sm text-ink-muted">No owner account is linked to this store yet.</p>
        ) : (
          <ul className="divide-y divide-line rounded-card border border-line bg-card">
            {owners.map((o) => {
              const profile = Array.isArray(o.profiles) ? o.profiles[0] : o.profiles;
              return (
                <li key={o.profile_id as string} className="flex flex-wrap justify-between gap-2 px-4 py-3 text-sm">
                  <span className="font-medium text-ink">{(profile as { full_name?: string } | null)?.full_name ?? 'Unnamed'}</span>
                  <span className="text-ink-muted capitalize">{o.role as string} · {o.is_active ? 'active' : 'inactive'}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="grid gap-4">
        <h2 className="font-display text-2xl text-burgundy">Subscription &amp; Plan Management</h2>
        <StoreSubscriptionManager
          storeId={id}
          currentPlan={snapshot?.currentPlan ?? null}
          plans={plans}
          usage={{ products: productsUsed, staff: staffUsed, storageMb: storageUsed }}
          activeAddons={snapshot?.activeAddons ?? []}
          history={history}
          todayIst={todayIst}
        />
      </section>

      <section className="grid gap-4">
        <h2 className="font-display text-2xl text-burgundy">Store-Specific Add-ons</h2>
        <StoreAddonsManager storeId={id} addons={snapshot?.allAddons ?? []} todayIst={todayIst} />
      </section>

      <PermanentStoreDeletePanel storeId={id} storeName={store.name as string} />
    </div>
  );
}
