import { notFound } from 'next/navigation';
import { StorefrontHomeTemplate } from '@/components/guest/templates/storefront-home-templates';
import { currentLocale } from '@/lib/i18n/server';
import { getStoreEnabledFeatures } from '@/lib/services/entitlements';
import { getStoreAppearance, listGlobalTemplates } from '@/lib/services/storefront-appearance';
import { getStoreBySlug, listCategories, listProducts, listStoreBrands } from '@/lib/services/storefront';
import { buildThemeCssVars, isTemplateId, resolveThemeTokens } from '@/lib/themes/templates';

export const dynamic = 'force-dynamic';

export default async function StoreHome({
  params,
  searchParams,
}: {
  params: Promise<{ storeSlug: string }>;
  searchParams: Promise<{ preview_template?: string; preview_palette?: string }>;
}) {
  const { storeSlug } = await params;
  const sp = await searchParams;
  const store = await getStoreBySlug(storeSlug);
  if (!store) notFound();

  const [locale, categories, featured, brands, enabledFeatures, appearance, templates] = await Promise.all([
    currentLocale(),
    listCategories(store.id),
    listProducts(store.id, { sort: 'featured', pageSize: 8 }),
    listStoreBrands(store.id, { withLogoOnly: true, limit: 12 }),
    getStoreEnabledFeatures(store.id),
    getStoreAppearance(store.id),
    listGlobalTemplates(),
  ]);

  const effectiveLocale = enabledFeatures.has('tamil_language') ? locale : 'en';

  // Optional template preview override (only affects visual preview rendering, never persists)
  const previewTpl = isTemplateId(sp.preview_template) ? sp.preview_template : null;
  const resolvedTheme = resolveThemeTokens(
    previewTpl
      ? {
          templateId: previewTpl,
          paletteId: sp.preview_palette || previewTpl,
          customColors: null,
        }
      : appearance,
    templates,
  );

  const content = (
    <StorefrontHomeTemplate
      templateId={resolvedTheme.templateId}
      storeSlug={storeSlug}
      store={store}
      categories={categories}
      featured={featured.items}
      brands={brands}
      locale={effectiveLocale}
      showTileCalculator={enabledFeatures.has('tile_calculator')}
      showVisualizer={enabledFeatures.has('room_visualiser')}
    />
  );

  if (previewTpl) {
    return (
      <div
        className="rounded-card bg-cream p-3 text-ink font-sans sm:p-5"
        style={buildThemeCssVars(resolvedTheme)}
        data-template={resolvedTheme.templateId}
      >
        <div className="mb-4 rounded-control border border-gold/50 bg-card px-3 py-2 text-xs font-medium text-ink">
          Preview Mode: <strong className="text-burgundy">{resolvedTheme.template.name}</strong> ({resolvedTheme.palette.name}) — Unpublished preview
        </div>
        {content}
      </div>
    );
  }

  return content;
}
