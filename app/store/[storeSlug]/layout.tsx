import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { SiteHeader } from '@/components/guest/site-header';
import { ActiveOrderTrackingBar } from '@/components/guest/active-order-tracking-bar';
import { GuestSessionInitializer } from '@/components/guest/guest-session-manager';
import { StoreFeatureSync } from '@/components/guest/store-feature-sync';
import { BackButton } from '@/components/ui/back-button';
import { getCartView } from '@/lib/services/cart';
import { listGuestOrders } from '@/lib/services/checkout';
import { getStoreEnabledFeatures } from '@/lib/services/entitlements';
import { readGuestSession } from '@/lib/services/guest';
import { countComparison, countWishlist } from '@/lib/services/guest-lists';
import { getStoreBySlug } from '@/lib/services/storefront';
import { getStoreAppearance, listGlobalTemplates } from '@/lib/services/storefront-appearance';
import { buildThemeCssVars, resolveThemeTokens } from '@/lib/themes/templates';
import { currentLocale } from '@/lib/i18n/server';

export default async function StoreLayout({ children, params }: { children: ReactNode; params: Promise<{ storeSlug: string }> }) {
  const { storeSlug } = await params;
  const store = await getStoreBySlug(storeSlug);
  if (!store) notFound();
  const [session, enabledFeatures, locale, appearance, templates] = await Promise.all([
    readGuestSession(store.id, storeSlug),
    getStoreEnabledFeatures(store.id),
    currentLocale(),
    getStoreAppearance(store.id),
    listGlobalTemplates(),
  ]);
  const [cart, wishlistCount, compareCount, guestOrders] = await Promise.all([
    session ? getCartView(store.id, session.id) : Promise.resolve(null),
    session ? countWishlist(store.id, session.id) : Promise.resolve(0),
    session ? countComparison(store.id, session.id) : Promise.resolve(0),
    session ? listGuestOrders(store.id, session.id) : Promise.resolve([]),
  ]);
  const ongoingOrders = guestOrders.filter((o) => o.isOngoing);

  const resolvedTheme = resolveThemeTokens(appearance, templates);
  const themeVars = buildThemeCssVars(resolvedTheme);

  return (
    <div
      className="min-h-screen overflow-x-clip bg-cream text-ink font-sans"
      data-template={resolvedTheme.templateId}
      style={{ ...themeVars, ['--store-brand' as string]: store.brandColour }}
    >
      <GuestSessionInitializer storeSlug={storeSlug} hasSession={Boolean(session)} />
      <StoreFeatureSync storeSlug={storeSlug} />
      <SiteHeader
        storeSlug={storeSlug}
        storeName={store.name}
        logoUrl={store.logoUrl}
        cartCount={cart?.itemCount ?? 0}
        wishlistCount={wishlistCount}
        compareCount={compareCount}
        locale={enabledFeatures.has('tamil_language') ? locale : 'en'}
        showVisualizer={enabledFeatures.has('room_visualiser')}
        showProjects={enabledFeatures.has('house_project_planner')}
        showTileCalculator={enabledFeatures.has('tile_calculator')}
        showCompare={enabledFeatures.has('product_compare')}
        showWishlist={enabledFeatures.has('wishlist')}
        showTamilLanguage={enabledFeatures.has('tamil_language')}
        showOrders={enabledFeatures.has('orders')}
        hasOrders={guestOrders.length > 0}
        ongoingOrderCount={ongoingOrders.length}
        templateId={resolvedTheme.templateId}
        storeCity={store.city}
        storeState={store.state}
        storePhone={store.phone}
      />
      <main className="mx-auto w-full min-w-0 max-w-content px-4 pb-28 pt-6 sm:px-6 md:pb-16">
        <Suspense fallback={null}>
          <BackButton fallbackHref={`/store/${storeSlug}`} />
        </Suspense>
        <ActiveOrderTrackingBar storeSlug={storeSlug} ongoingOrders={ongoingOrders} />
        {children}
      </main>
      <footer className="border-t border-line bg-card">
        <div className="mx-auto flex max-w-content flex-col gap-4 px-4 py-8 text-sm text-ink-muted sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              {store.logoUrl ? (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-control border border-line bg-white p-1">
                  <img src={store.logoUrl} alt={`${store.name} Logo`} className="h-full w-full object-contain" />
                </div>
              ) : null}
              <div>
                <p className="font-display text-lg text-burgundy">{store.name}</p>
                {store.legalName && store.legalName !== store.name ? <p className="text-xs">{store.legalName}</p> : null}
                <p className="mt-1 text-xs">
                  {[store.city, store.state].filter(Boolean).join(', ')}
                  {store.phone ? ` · ${store.phone}` : ''}
                </p>
                {store.gstin ? <p className="text-xs">GSTIN {store.gstin}</p> : null}
              </div>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs text-ink-muted">Powered by ZENTRO Networks</p>
              <Link href="/" className="mt-1 inline-block text-xs font-medium text-burgundy hover:underline">
                About ZENTRO BuildMart &rarr;
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
