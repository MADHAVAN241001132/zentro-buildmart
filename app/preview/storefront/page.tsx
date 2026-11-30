import Link from 'next/link';
import { SiteHeader } from '@/components/guest/site-header';
import { StorefrontHomeTemplate } from '@/components/guest/templates/storefront-home-templates';
import { getAdminContext } from '@/lib/services/admin';
import { getStoreEnabledFeatures } from '@/lib/services/entitlements';
import { getOwnerContext } from '@/lib/services/owner';
import {
  getStoreBySlug,
  listCategories,
  listProducts,
  listStoreBrands,
  type BrandInfo,
  type CategoryInfo,
  type ProductSummary,
  type StoreInfo,
} from '@/lib/services/storefront';
import { listGlobalTemplates } from '@/lib/services/storefront-appearance';
import {
  buildThemeCssVars,
  isTemplateId,
  resolveThemeTokens,
  type ColorPalette,
} from '@/lib/themes/templates';

export const dynamic = 'force-dynamic';

function buildOnboardingSampleData(storeName: string, storeLogoUrl?: string): {
  store: StoreInfo;
  categories: CategoryInfo[];
  featured: ProductSummary[];
  brands: BrandInfo[];
} {
  const displayName = storeName.trim() || 'New Showroom Preview';
  const store: StoreInfo = {
    id: 'preview-onboarding-store',
    slug: 'preview-store',
    name: displayName,
    legalName: `${displayName} (Sample Onboarding Preview)`,
    businessDescription: 'Sample preview catalogue showing how your storefront will look once products and categories are added.',
    city: 'Chennai',
    state: 'Tamil Nadu',
    phone: '+91 98765 43210',
    gstin: '33AAAAA0000A1Z5',
    brandColour: '#6A0D2A',
    logoUrl: storeLogoUrl && storeLogoUrl.trim() ? storeLogoUrl.trim() : '/images/zentro-logo.png',
    bannerUrl: '/images/showroom-hero.webp',
    tagline: 'Tiles · Sanitaryware · Bathroom Fittings · Doors',
    paymentSettings: {
      onlineEnabled: true,
      cashEnabled: true,
      paymentExpiryMinutes: 30,
      orderPrefix: 'ORD',
    },
  };

  const categories: CategoryInfo[] = [
    { id: 'c1', slug: 'floor-tiles', name: 'Floor Tiles', imageUrl: '/placeholders/floor-tiles.svg', productCount: 18 },
    { id: 'c2', slug: 'wall-tiles', name: 'Wall Tiles', imageUrl: '/placeholders/wall-tiles.svg', productCount: 14 },
    { id: 'c3', slug: 'sanitaryware', name: 'Sanitaryware', imageUrl: '/placeholders/sanitaryware.svg', productCount: 12 },
    { id: 'c4', slug: 'bathroom-fittings', name: 'Bathroom Fittings', imageUrl: '/placeholders/taps.svg', productCount: 16 },
    { id: 'c5', slug: 'steel-doors', name: 'Designer Doors', imageUrl: '/placeholders/steel-doors.svg', productCount: 9 },
  ];

  const makeProduct = (
    id: string,
    name: string,
    sku: string,
    categoryName: string,
    categorySlug: string,
    brand: string,
    pricePaise: number,
    unit: string,
    sizeLabel: string,
    imageUrl: string,
    flags?: { isBestSeller?: boolean; isNewArrival?: boolean; isSpecialOffer?: boolean },
  ): ProductSummary => ({
    id,
    slug: id,
    name,
    sku,
    brand,
    brandSlug: brand.toLowerCase().replace(/\s+/g, '-'),
    categorySlug,
    categoryName,
    unitOfSale: unit,
    isFeatured: true,
    isNewArrival: Boolean(flags?.isNewArrival),
    isBestSeller: Boolean(flags?.isBestSeller),
    isSpecialOffer: Boolean(flags?.isSpecialOffer),
    defaultVariant: {
      id: `${id}-v1`,
      sku: `${sku}-V1`,
      label: sizeLabel,
      sizeLabel,
      salePricePaise: pricePaise,
      mrpPaise: Math.round(pricePaise * 1.15),
      priceUnit: unit,
      piecesPerBox: 4,
      coverageSqftPerBox: 16,
      isDefault: true,
      availableUnits: 48,
    },
    variantCount: 2,
    imageUrl,
    inStock: true,
  });

  const featured: ProductSummary[] = [
    makeProduct('p1', 'Italian Marble Finish Floor Tile', 'ZNT-FT-101', 'Floor Tiles', 'floor-tiles', 'Kajaria', 129900, 'box', '600 × 600 mm', '/placeholders/floor-tiles.svg', { isBestSeller: true }),
    makeProduct('p2', 'Chrome Single Lever Basin Mixer', 'ZNT-BF-202', 'Bathroom Fittings', 'bathroom-fittings', 'Jaquar', 249900, 'piece', 'Brass Chrome', '/placeholders/taps.svg', { isSpecialOffer: true }),
    makeProduct('p3', 'Wall Hung Ceramic Counter Basin', 'ZNT-SW-303', 'Sanitaryware', 'sanitaryware', 'Hindware', 425000, 'piece', '520 × 410 mm', '/placeholders/wash-basins.svg'),
    makeProduct('p4', 'Premium Rain Shower Set', 'ZNT-BF-404', 'Bathroom Fittings', 'bathroom-fittings', 'Kohler', 799900, 'set', '10-inch Overhead', '/placeholders/kitchen-fittings.svg', { isNewArrival: true }),
    makeProduct('p5', 'One Piece Rimless EWC', 'ZNT-SW-505', 'Sanitaryware', 'sanitaryware', 'Cera', 999900, 'piece', 'Dual Flush', '/placeholders/sanitaryware.svg'),
    makeProduct('p6', 'Designer Steel Entrance Door', 'ZNT-DR-606', 'Designer Doors', 'steel-doors', 'Tata Pravesh', 1850000, 'piece', '7 × 3 ft', '/placeholders/steel-doors.svg', { isBestSeller: true }),
  ];

  const brands: BrandInfo[] = [
    { id: 'b1', slug: 'kajaria', name: 'Kajaria', logoUrl: null },
    { id: 'b2', slug: 'jaquar', name: 'Jaquar', logoUrl: null },
    { id: 'b3', slug: 'hindware', name: 'Hindware', logoUrl: null },
    { id: 'b4', slug: 'kohler', name: 'Kohler', logoUrl: null },
  ];

  return { store, categories, featured, brands };
}

export default async function StorefrontPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{
    templateId?: string;
    paletteId?: string;
    customColors?: string;
    storeSlug?: string;
    storeName?: string;
    storeLogoUrl?: string;
  }>;
}) {
  const [admin, owner, sp, templates] = await Promise.all([
    getAdminContext(),
    getOwnerContext(),
    searchParams,
    listGlobalTemplates(),
  ]);

  if (!admin && !owner) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream p-6 text-center text-ink">
        <div className="max-w-md rounded-card border border-line bg-card p-6 shadow-rest">
          <h1 className="font-display text-xl text-burgundy">Preview Authentication Required</h1>
          <p className="mt-2 text-sm text-ink-muted">
            Sign in as Super Admin or Store Owner to preview unpublished storefront templates.
          </p>
        </div>
      </div>
    );
  }

  const templateId = isTemplateId(sp.templateId) ? sp.templateId : 'royal_heritage';
  const paletteId = sp.paletteId || templateId;
  let customColors: Partial<ColorPalette> | null = null;
  if (sp.customColors) {
    try {
      const parsed = JSON.parse(sp.customColors);
      if (parsed && typeof parsed === 'object') customColors = parsed as Partial<ColorPalette>;
    } catch {
      customColors = null;
    }
  }

  const resolvedTheme = resolveThemeTokens({ templateId, paletteId, customColors }, templates);
  const themeVars = buildThemeCssVars(resolvedTheme);

  let store: StoreInfo | null = null;
  let categories: CategoryInfo[] = [];
  let featured: ProductSummary[] = [];
  let brands: BrandInfo[] = [];
  let enabledFeatures = new Set<string>(['tile_calculator', 'product_compare', 'wishlist', 'orders', 'tamil_language']);
  let isSampleData = false;

  if (sp.storeSlug) {
    const existingStore = await getStoreBySlug(sp.storeSlug);
    if (existingStore && (admin || owner?.storeId === existingStore.id)) {
      store = existingStore;
      const [cats, prods, storeBrands, features] = await Promise.all([
        listCategories(existingStore.id),
        listProducts(existingStore.id, { sort: 'featured', pageSize: 8 }),
        listStoreBrands(existingStore.id, { withLogoOnly: true, limit: 12 }),
        getStoreEnabledFeatures(existingStore.id),
      ]);
      categories = cats;
      featured = prods.items;
      brands = storeBrands;
      enabledFeatures = features;
    }
  }

  if (!store) {
    const sample = buildOnboardingSampleData(sp.storeName ?? '', sp.storeLogoUrl);
    store = sample.store;
    categories = sample.categories;
    featured = sample.featured;
    brands = sample.brands;
    isSampleData = true;
  }

  return (
    <div
      className="min-h-screen overflow-x-clip bg-cream text-ink font-sans"
      data-template={resolvedTheme.templateId}
      style={{ ...themeVars, ['--store-brand' as string]: store.brandColour }}
    >
      <div className="border-b border-gold/40 bg-burgundy-deep px-4 py-1.5 text-center text-[11px] font-medium text-on-primary">
        Isolated Template Preview: <strong className="text-gold">{resolvedTheme.template.name}</strong> ({resolvedTheme.palette.name})
        {isSampleData ? ' · Sample Onboarding Catalogue (not saved to database)' : ' · Live Store Catalogue'}
      </div>

      <SiteHeader
        storeSlug={store.slug}
        storeName={store.name}
        logoUrl={store.logoUrl}
        cartCount={0}
        wishlistCount={0}
        compareCount={0}
        locale="en"
        showVisualizer={enabledFeatures.has('room_visualiser')}
        showProjects={enabledFeatures.has('house_project_planner')}
        showTileCalculator={enabledFeatures.has('tile_calculator')}
        showCompare={enabledFeatures.has('product_compare')}
        showWishlist={enabledFeatures.has('wishlist')}
        showTamilLanguage={enabledFeatures.has('tamil_language')}
        showOrders={enabledFeatures.has('orders')}
        templateId={resolvedTheme.templateId}
        storeCity={store.city}
        storeState={store.state}
        storePhone={store.phone}
      />

      <main className="mx-auto w-full min-w-0 max-w-content px-4 pb-24 pt-6 sm:px-6 md:pb-16">
        <StorefrontHomeTemplate
          templateId={resolvedTheme.templateId}
          storeSlug={store.slug}
          store={store}
          categories={categories}
          featured={featured}
          brands={brands}
          locale="en"
          showTileCalculator={enabledFeatures.has('tile_calculator')}
          showVisualizer={enabledFeatures.has('room_visualiser')}
        />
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
