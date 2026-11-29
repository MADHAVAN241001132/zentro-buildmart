import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Calculator,
  Camera,
  CheckCircle2,
  ChevronRight,
  Grid3X3,
  Headphones,
  Leaf,
  PackageCheck,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { ProductCard } from '@/components/guest/product-card';
import { RemoteImage } from '@/components/guest/remote-image';
import { EmptyState } from '@/components/ui/empty-state';
import { ZentroLogo } from '@/components/ui/zentro-logo';
import { createTranslator } from '@/lib/i18n/translate';
import type { Locale } from '@/lib/i18n/locales';
import type { BrandInfo, CategoryInfo, ProductSummary, StoreInfo } from '@/lib/services/storefront';
import type { TemplateId } from '@/lib/themes/templates';

export interface StorefrontHomeProps {
  templateId: TemplateId;
  storeSlug: string;
  store: StoreInfo;
  categories: CategoryInfo[];
  featured: ProductSummary[];
  brands: BrandInfo[];
  locale: Locale;
  showTileCalculator: boolean;
  showVisualizer: boolean;
}

function HeroVisual({ store, darkOverlay = false }: { store: StoreInfo; darkOverlay?: boolean }) {
  if (store.bannerUrl) {
    return (
      <RemoteImage
        src={store.bannerUrl}
        alt={`${store.name} Showroom Banner`}
        wrapperClassName="aspect-[16/9] w-full bg-burgundy-deep/20"
        imgClassName="h-full w-full object-cover"
        fallback={
          <div className="flex aspect-[16/9] w-full flex-col items-center justify-center p-6 text-center">
            <p className="font-display text-2xl text-gold">{store.name}</p>
          </div>
        }
      />
    );
  }
  if (store.slug === 'zentro-buildmart-showroom') {
    return (
      <Image
        src="/images/showroom-hero.webp"
        alt={`${store.name} Digital Showroom`}
        width={1024}
        height={682}
        priority
        sizes="(max-width: 767px) 100vw, (max-width: 1279px) 46vw, 560px"
        className="h-full w-full object-cover"
      />
    );
  }
  return (
    <div
      className={`flex aspect-[16/9] w-full flex-col items-center justify-center p-8 text-center ${
        darkOverlay
          ? 'bg-gradient-to-br from-burgundy-deep via-burgundy to-black/70 text-on-primary'
          : 'bg-gradient-to-br from-burgundy via-burgundy-deep to-black/60 text-on-primary'
      }`}
    >
      {store.logoUrl ? (
        <div className="mb-3 flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-white/95 p-2 shadow-rest">
          <img src={store.logoUrl} alt={`${store.name} Logo`} className="h-full w-full object-contain" />
        </div>
      ) : (
        <ZentroLogo size={56} className="mb-3 rounded-xl shadow-rest" alt={`${store.name} powered by ZENTRO BuildMart`} />
      )}
      <p className="font-display text-2xl text-gold">{store.name}</p>
      {store.tagline ? <p className="mt-1 text-xs text-on-primary/85">{store.tagline}</p> : null}
    </div>
  );
}

function BrandsSection({
  storeSlug,
  brands,
  heading,
}: {
  storeSlug: string;
  brands: BrandInfo[];
  heading: string;
}) {
  if (brands.length === 0) return null;
  return (
    <section aria-labelledby="brands-heading" className="grid gap-4">
      <h2 id="brands-heading" className="font-display text-2xl text-burgundy">
        {heading}
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {brands.map((brand) => {
          const tile = (
            <span className="flex aspect-[3/2] w-full items-center justify-center rounded-control bg-cream px-2 text-center font-display text-sm text-burgundy">
              {brand.name}
            </span>
          );
          return (
            <li key={brand.id}>
              <Link
                href={`/store/${storeSlug}/category/all?brand=${encodeURIComponent(brand.slug)}`}
                className="flex flex-col gap-2.5 rounded-card border border-line bg-card p-3.5 shadow-rest transition hover:shadow-hover"
              >
                {brand.logoUrl ? (
                  <RemoteImage
                    src={brand.logoUrl}
                    alt={brand.name}
                    wrapperClassName="aspect-[3/2] w-full rounded-control bg-cream"
                    imgClassName="h-full w-full object-contain p-2.5"
                    fallback={tile}
                  />
                ) : (
                  tile
                )}
                <span className="truncate text-xs font-semibold text-ink">{brand.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export async function StorefrontHomeTemplate(props: StorefrontHomeProps) {
  const { templateId, storeSlug, store, categories, featured, brands, locale, showTileCalculator, showVisualizer } = props;
  const t = createTranslator(locale);
  const base = `/store/${storeSlug}`;

  const ctaGroup = (primaryClass: string, secondaryClass: string) => (
    <div className="flex flex-wrap gap-3 pt-2">
      <Link href={`${base}/category/all`} className={primaryClass}>
        {t('home.browse')}
        <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden />
      </Link>
      {showTileCalculator ? (
        <Link href={`${base}/tools/tile-calculator`} className={secondaryClass}>
          <Calculator className="mr-1.5 h-4 w-4" aria-hidden />
          {t('home.tileCalculator')}
        </Link>
      ) : null}
      {showVisualizer ? (
        <Link href={`${base}/visualizer`} className={secondaryClass}>
          <Camera className="mr-1.5 h-4 w-4" aria-hidden />
          {t('nav.visualizer')}
        </Link>
      ) : null}
    </div>
  );

  // 1. ROYAL HERITAGE (Default — preserves original Burgundy/Cream/Gold layout with refined trust badges & gold accents)
  if (templateId === 'royal_heritage') {
    return (
      <div className="flex flex-col gap-12">
        <section className="relative grid gap-6 overflow-hidden rounded-card bg-gradient-to-br from-burgundy-deep via-burgundy to-burgundy-deep px-4 py-6 text-on-primary shadow-hover sm:px-6 sm:py-8 md:grid-cols-[1.15fr_1fr] md:items-center md:gap-8 md:px-10 md:py-12">
          <div className="grid gap-4">
            <p className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.25em] text-gold">
              <Award className="h-3.5 w-3.5" aria-hidden />
              {t('home.eyebrow')}
            </p>
            <h1 className="font-display text-3xl leading-tight [overflow-wrap:anywhere] sm:text-4xl lg:text-5xl">
              {t('home.welcome', { name: store.name })}
            </h1>
            {store.tagline ? <p className="text-base font-medium tracking-wide text-gold">{store.tagline}</p> : null}
            {store.businessDescription ? <p className="max-w-2xl text-on-primary/85">{store.businessDescription}</p> : null}
            <p className="max-w-xl text-on-primary/80">{t('home.intro')}</p>
            {ctaGroup(
              'inline-flex min-h-[44px] items-center justify-center rounded-control bg-gold px-5 py-2.5 text-sm font-semibold text-on-accent transition hover:brightness-105',
              'inline-flex min-h-[44px] items-center justify-center rounded-control border border-on-primary/40 px-5 py-2.5 text-sm font-semibold text-on-primary transition hover:bg-white/10',
            )}
            <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2 border-t border-gold/25 pt-3 text-xs text-on-primary/90">
              <span className="inline-flex items-center gap-1.5"><Truck className="h-3.5 w-3.5 text-gold" /> Fast Delivery</span>
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-gold" /> Genuine Products</span>
              <span className="inline-flex items-center gap-1.5"><Headphones className="h-3.5 w-3.5 text-gold" /> Expert Support</span>
            </div>
          </div>
          <div className="w-full overflow-hidden rounded-card border border-gold/40 bg-burgundy-deep/40 shadow-rest">
            <HeroVisual store={store} darkOverlay />
          </div>
        </section>

        <section aria-labelledby="categories-heading" className="grid gap-5">
          <div className="flex items-end justify-between">
            <h2 id="categories-heading" className="border-l-4 border-gold pl-3 font-display text-2xl text-burgundy">{t('home.categories')}</h2>
            <Link href={`${base}/category/all`} className="text-sm font-semibold text-burgundy hover:underline">{t('home.viewAll')}</Link>
          </div>
          {categories.length === 0 ? (
            <EmptyState title="Catalogue being prepared" body="Our product collection is being prepared. Visit us again soon to explore our latest products." />
          ) : (
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {categories.map((category) => (
                <li key={category.id}>
                  <Link href={`${base}/category/${category.slug}`} className="flex h-full flex-col overflow-hidden rounded-card border border-line bg-card shadow-rest transition hover:shadow-hover">
                    {category.imageUrl ? (
                      <RemoteImage src={category.imageUrl} alt="" wrapperClassName="aspect-[16/9] w-full bg-cream" fallback={<span aria-hidden className="block aspect-[16/9] w-full bg-burgundy" />} />
                    ) : null}
                    <span className="p-3.5 pb-0 font-display text-base text-ink [overflow-wrap:anywhere] sm:p-5 sm:pb-0 sm:text-lg">{category.name}</span>
                    <span className="mt-2 p-3.5 pt-0 text-xs text-ink-muted sm:mt-4 sm:p-5 sm:pt-0 sm:text-sm">{t('home.productCount', { count: category.productCount })}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <BrandsSection storeSlug={storeSlug} brands={brands} heading={t('home.brands')} />

        <section aria-labelledby="featured-heading" className="grid gap-5">
          <div className="flex items-end justify-between">
            <h2 id="featured-heading" className="font-display text-2xl text-burgundy">{t('home.featured')}</h2>
            <Link href={`${base}/category/all`} className="text-sm font-semibold text-burgundy">{t('home.viewAll')}</Link>
          </div>
          {featured.length === 0 ? (
            <EmptyState title="No products yet" body="Our product collection is being prepared." />
          ) : (
            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((product) => (
                <li key={product.id}><ProductCard storeSlug={storeSlug} product={product} templateId={templateId} /></li>
              ))}
            </ul>
          )}
        </section>
      </div>
    );
  }

  // 2. ARCTIC LUXE (Modern architectural, prominent search, cool geometric hero, crisp white cards)
  if (templateId === 'arctic_luxe') {
    return (
      <div className="flex flex-col gap-10">
        <section className="relative overflow-hidden rounded-2xl border border-line bg-card shadow-rest">
          <div className="grid items-center gap-6 p-6 md:grid-cols-[1.1fr_1fr] md:p-10">
            <div className="grid gap-4">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-cream px-3 py-1 text-xs font-semibold text-burgundy">
                <Sparkles className="h-3.5 w-3.5 text-gold" />
                {t('home.eyebrow')}
              </span>
              <h1 className="font-display text-3xl font-bold tracking-tight text-burgundy sm:text-4xl lg:text-5xl">
                {t('home.welcome', { name: store.name })}
              </h1>
              {store.tagline ? <p className="text-base font-medium text-gold">{store.tagline}</p> : null}
              <p className="max-w-xl text-sm text-ink-muted sm:text-base">{store.businessDescription || t('home.intro')}</p>
              <form action={`${base}/category/all`} method="get" className="flex max-w-md items-center gap-2 rounded-full border border-line bg-cream/70 p-1.5">
                <Search className="ml-3 h-4 w-4 shrink-0 text-ink-muted" />
                <input
                  type="search"
                  name="q"
                  placeholder="Search tiles, sanitaryware, fittings..."
                  className="w-full bg-transparent px-1 text-sm text-ink placeholder:text-ink-muted focus:outline-none"
                />
                <button type="submit" className="rounded-full bg-burgundy px-4 py-2 text-xs font-semibold text-on-primary transition hover:brightness-110">
                  Search
                </button>
              </form>
              {ctaGroup(
                'inline-flex min-h-[44px] items-center justify-center rounded-full bg-burgundy px-6 py-2.5 text-sm font-semibold text-on-primary transition hover:brightness-110',
                'inline-flex min-h-[44px] items-center justify-center rounded-full border border-burgundy/30 bg-cream/60 px-5 py-2.5 text-sm font-semibold text-burgundy transition hover:bg-cream',
              )}
            </div>
            <div className="overflow-hidden rounded-xl border border-line shadow-sm">
              <HeroVisual store={store} />
            </div>
          </div>
          <div className="grid grid-cols-1 divide-y divide-line border-t border-line bg-cream/50 text-xs font-medium text-ink sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="flex items-center gap-2.5 px-5 py-3"><Truck className="h-4 w-4 text-gold" /><span>Curated Showroom Catalogue</span></div>
            <div className="flex items-center gap-2.5 px-5 py-3"><ShieldCheck className="h-4 w-4 text-gold" /><span>Verified Store Specifications</span></div>
            <div className="flex items-center gap-2.5 px-5 py-3"><CheckCircle2 className="h-4 w-4 text-gold" /><span>Direct Store Ordering</span></div>
          </div>
        </section>

        <section aria-labelledby="categories-heading" className="grid gap-4">
          <div className="flex items-center justify-between">
            <h2 id="categories-heading" className="border-l-4 border-gold pl-3 font-display text-2xl font-bold text-burgundy">{t('home.categories')}</h2>
            <Link href={`${base}/category/all`} className="text-sm font-semibold text-burgundy hover:underline">{t('home.viewAll')}</Link>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {categories.map((cat) => (
              <li key={cat.id}>
                <Link href={`${base}/category/${cat.slug}`} className="flex h-full flex-col items-center rounded-xl border border-line bg-card p-3 text-center shadow-xs transition hover:-translate-y-0.5 hover:border-gold hover:shadow-rest">
                  {cat.imageUrl ? (
                    <RemoteImage src={cat.imageUrl} alt="" wrapperClassName="mb-2.5 aspect-square w-16 rounded-lg bg-cream" imgClassName="h-full w-full object-cover" fallback={<Grid3X3 className="h-6 w-6 text-burgundy" />} />
                  ) : (
                    <span className="mb-2.5 flex h-14 w-14 items-center justify-center rounded-lg bg-cream text-burgundy"><Grid3X3 className="h-6 w-6" /></span>
                  )}
                  <span className="text-sm font-semibold text-ink [overflow-wrap:anywhere]">{cat.name}</span>
                  <span className="mt-0.5 text-[11px] text-ink-muted">{cat.productCount} items</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="featured-heading" className="grid gap-4">
          <div className="flex items-center justify-between">
            <h2 id="featured-heading" className="border-l-4 border-gold pl-3 font-display text-2xl font-bold text-burgundy">{t('home.featured')}</h2>
            <Link href={`${base}/category/all`} className="text-sm font-semibold text-burgundy hover:underline">{t('home.viewAll')}</Link>
          </div>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((product) => (
              <li key={product.id}><ProductCard storeSlug={storeSlug} product={product} templateId={templateId} /></li>
            ))}
          </ul>
        </section>

        <BrandsSection storeSlug={storeSlug} brands={brands} heading={t('home.brands')} />
      </div>
    );
  }

  // 3. AMETHYST ROYALE (Boutique editorial, rounded lilac cards, subtle gold accents)
  if (templateId === 'amethyst_royale') {
    return (
      <div className="flex flex-col gap-10">
        <section className="overflow-hidden rounded-3xl bg-gradient-to-r from-burgundy-deep via-burgundy to-burgundy-deep text-on-primary shadow-hover">
          <div className="grid items-center gap-8 p-6 md:grid-cols-[1.1fr_1fr] md:p-10">
            <div className="grid gap-4">
              <p className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-gold">
                <Sparkles className="h-3.5 w-3.5" aria-hidden />
                {t('home.eyebrow')}
              </p>
              <h1 className="font-display text-4xl font-semibold leading-tight sm:text-5xl">
                {t('home.welcome', { name: store.name })}
              </h1>
              {store.tagline ? <p className="text-base text-gold">{store.tagline}</p> : null}
              <p className="max-w-xl text-sm text-on-primary/85 sm:text-base">{store.businessDescription || t('home.intro')}</p>
              {ctaGroup(
                'inline-flex min-h-[44px] items-center justify-center rounded-full bg-gold px-6 py-2.5 text-sm font-semibold text-on-accent transition hover:brightness-105',
                'inline-flex min-h-[44px] items-center justify-center rounded-full border border-on-primary/40 px-5 py-2.5 text-sm font-semibold text-on-primary transition hover:bg-white/10',
              )}
            </div>
            <div className="overflow-hidden rounded-2xl border border-gold/40 shadow-rest">
              <HeroVisual store={store} darkOverlay />
            </div>
          </div>
          <div className="grid grid-cols-2 divide-y divide-line border-t border-line bg-card/95 text-xs font-medium text-ink sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="flex items-center gap-2 px-4 py-3"><Truck className="h-4 w-4 shrink-0 text-burgundy" /><span>Fast Delivery</span></div>
            <div className="flex items-center gap-2 px-4 py-3"><BadgeCheck className="h-4 w-4 shrink-0 text-burgundy" /><span>100% Genuine Products</span></div>
            <div className="flex items-center gap-2 px-4 py-3"><Headphones className="h-4 w-4 shrink-0 text-burgundy" /><span>Dedicated Support</span></div>
            <div className="flex items-center gap-2 px-4 py-3"><ShieldCheck className="h-4 w-4 shrink-0 text-burgundy" /><span>Best Price Assurance</span></div>
          </div>
        </section>

        <section aria-labelledby="categories-heading" className="grid gap-4">
          <div className="flex items-center justify-between">
            <h2 id="categories-heading" className="font-display text-3xl font-semibold text-burgundy">{t('home.categories')}</h2>
            <Link href={`${base}/category/all`} className="text-sm font-semibold text-burgundy hover:underline">{t('home.viewAll')}</Link>
          </div>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
            {categories.map((cat) => (
              <li key={cat.id}>
                <Link href={`${base}/category/${cat.slug}`} className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-card p-3 text-center shadow-xs transition hover:border-burgundy/50 hover:shadow-rest">
                  {cat.imageUrl ? (
                    <RemoteImage src={cat.imageUrl} alt="" wrapperClassName="mb-2 aspect-[4/3] w-full rounded-xl bg-cream" imgClassName="h-full w-full object-cover" fallback={<span className="block aspect-[4/3] w-full rounded-xl bg-cream" />} />
                  ) : null}
                  <span className="font-display text-lg font-semibold text-ink">{cat.name}</span>
                  <span className="text-xs text-ink-muted">{t('home.productCount', { count: cat.productCount })}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="featured-heading" className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="featured-heading" className="font-display text-3xl font-semibold text-burgundy">{t('home.featured')}</h2>
            <div className="flex flex-wrap gap-2">
              <Link href={`${base}/category/all`} className="rounded-full bg-burgundy px-3.5 py-1.5 text-xs font-semibold text-on-primary">All</Link>
              {categories.slice(0, 4).map((c) => (
                <Link key={c.id} href={`${base}/category/${c.slug}`} className="rounded-full border border-line bg-card px-3.5 py-1.5 text-xs font-medium text-ink hover:border-burgundy">
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((product) => (
              <li key={product.id}><ProductCard storeSlug={storeSlug} product={product} templateId={templateId} /></li>
            ))}
          </ul>
        </section>

        <BrandsSection storeSlug={storeSlug} brands={brands} heading={t('home.brands')} />
      </div>
    );
  }

  // 4. COASTAL ATELIER (Teal & Peach-Beige asymmetric architectural hero, large photographic categories)
  if (templateId === 'coastal_atelier') {
    return (
      <div className="flex flex-col gap-10">
        <section className="overflow-hidden rounded-2xl border border-line bg-card shadow-hover">
          <div className="grid bg-burgundy text-on-primary md:grid-cols-[1.05fr_1.15fr]">
            <div className="flex flex-col justify-center gap-4 p-6 sm:p-8 md:p-10">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">{t('home.eyebrow')}</p>
              <h1 className="font-display text-3xl leading-tight sm:text-4xl lg:text-5xl">
                {t('home.welcome', { name: store.name })}
              </h1>
              {store.tagline ? <p className="text-sm font-medium text-gold">{store.tagline}</p> : null}
              <p className="text-sm text-on-primary/85">{store.businessDescription || t('home.intro')}</p>
              {ctaGroup(
                'inline-flex min-h-[44px] items-center justify-center rounded-full bg-gold px-6 py-2.5 text-sm font-semibold text-on-accent transition hover:brightness-105',
                'inline-flex min-h-[44px] items-center justify-center rounded-full border border-on-primary/40 px-5 py-2.5 text-sm font-semibold text-on-primary transition hover:bg-white/10',
              )}
            </div>
            <div className="min-h-[240px] border-t border-gold/30 bg-burgundy-deep md:border-l-4 md:border-t-0">
              <HeroVisual store={store} darkOverlay />
            </div>
          </div>
          <div className="grid grid-cols-2 divide-y divide-line bg-card text-xs font-medium text-ink sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="flex items-center gap-2 px-4 py-3"><Truck className="h-4 w-4 shrink-0 text-burgundy" /><span>Fast Delivery</span></div>
            <div className="flex items-center gap-2 px-4 py-3"><BadgeCheck className="h-4 w-4 shrink-0 text-burgundy" /><span>Genuine Products</span></div>
            <div className="flex items-center gap-2 px-4 py-3"><Headphones className="h-4 w-4 shrink-0 text-burgundy" /><span>Expert Support</span></div>
            <div className="flex items-center gap-2 px-4 py-3"><PackageCheck className="h-4 w-4 shrink-0 text-burgundy" /><span>Wide Product Range</span></div>
          </div>
        </section>

        <section aria-labelledby="categories-heading" className="grid gap-4">
          <div className="flex items-end justify-between">
            <h2 id="categories-heading" className="border-l-4 border-gold pl-3 font-display text-2xl text-burgundy">{t('home.categories')}</h2>
            <Link href={`${base}/category/all`} className="text-sm font-semibold text-burgundy hover:underline">{t('home.viewAll')}</Link>
          </div>
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {categories.map((cat) => (
              <li key={cat.id}>
                <Link href={`${base}/category/${cat.slug}`} className="group flex h-full flex-col overflow-hidden rounded-xl border border-line bg-card shadow-xs transition hover:shadow-rest">
                  {cat.imageUrl ? (
                    <RemoteImage src={cat.imageUrl} alt="" wrapperClassName="aspect-[16/10] w-full bg-cream" imgClassName="h-full w-full object-cover transition group-hover:scale-105" fallback={<span className="block aspect-[16/10] w-full bg-cream" />} />
                  ) : null}
                  <div className="p-3.5">
                    <p className="font-display text-lg text-ink">{cat.name}</p>
                    <p className="text-xs text-ink-muted">{t('home.productCount', { count: cat.productCount })}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="featured-heading" className="grid gap-4">
          <div className="flex items-end justify-between">
            <h2 id="featured-heading" className="border-l-4 border-gold pl-3 font-display text-2xl text-burgundy">{t('home.featured')}</h2>
            <Link href={`${base}/category/all`} className="text-sm font-semibold text-burgundy hover:underline">{t('home.viewAll')}</Link>
          </div>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((product) => (
              <li key={product.id}><ProductCard storeSlug={storeSlug} product={product} templateId={templateId} /></li>
            ))}
          </ul>
        </section>

        <BrandsSection storeSlug={storeSlug} brands={brands} heading={t('home.brands')} />
      </div>
    );
  }

  // 5. URBAN EDGE (Commercial marketplace: bold Navy + Mustard strip + Left Category Sidebar Rail + Compact Grid)
  if (templateId === 'urban_edge') {
    return (
      <div className="flex flex-col gap-8">
        <section className="overflow-hidden rounded-xl border border-line bg-burgundy text-on-primary shadow-rest">
          <div className="grid items-center gap-6 p-6 md:grid-cols-[1.15fr_1fr] md:p-8">
            <div className="grid gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">{t('home.eyebrow')}</p>
              <h1 className="font-display text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
                {t('home.welcome', { name: store.name })}
              </h1>
              <p className="max-w-xl text-sm text-on-primary/85">{store.businessDescription || store.tagline || t('home.intro')}</p>
              {ctaGroup(
                'inline-flex min-h-[44px] items-center justify-center rounded-control bg-gold px-5 py-2.5 text-sm font-bold text-on-accent transition hover:brightness-105',
                'inline-flex min-h-[44px] items-center justify-center rounded-control border border-on-primary/40 px-5 py-2.5 text-sm font-semibold text-on-primary transition hover:bg-white/10',
              )}
            </div>
            <div className="overflow-hidden rounded-lg border border-white/15">
              <HeroVisual store={store} darkOverlay />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 bg-gold px-5 py-2.5 text-xs font-bold text-on-accent sm:grid-cols-4">
            <span>Wide Product Range</span>
            <span>Bulk &amp; Project Supply</span>
            <span>Verified Specifications</span>
            <span>Direct Store Ordering</span>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[240px_1fr] lg:items-start">
          <aside className="rounded-xl border border-line bg-card p-3 shadow-xs">
            <div className="mb-2 flex items-center justify-between rounded-lg bg-burgundy px-3 py-2 text-xs font-bold uppercase tracking-wider text-on-primary">
              <span>Shop by Category</span>
              <Grid3X3 className="h-4 w-4 text-gold" />
            </div>
            <ul className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`${base}/category/${cat.slug}`}
                    className="flex items-center justify-between rounded-md px-2.5 py-2 text-xs font-medium text-ink transition hover:bg-cream hover:text-burgundy"
                  >
                    <span className="truncate">{cat.name}</span>
                    <ChevronRight className="ml-2 h-3.5 w-3.5 shrink-0 text-ink-muted" />
                  </Link>
                </li>
              ))}
              <li className="col-span-2 mt-1 sm:col-span-3 lg:col-span-1">
                <Link href={`${base}/category/all`} className="block rounded-md bg-gold/25 px-2.5 py-2 text-center text-xs font-bold text-ink hover:bg-gold/40">
                  {t('home.viewAll')}
                </Link>
              </li>
            </ul>
          </aside>

          <div className="grid gap-6">
            <section aria-labelledby="featured-heading" className="grid gap-4">
              <div className="flex items-center justify-between">
                <h2 id="featured-heading" className="border-l-4 border-gold pl-3 font-display text-2xl font-bold text-burgundy">
                  {t('home.featured')}
                </h2>
                <Link href={`${base}/category/all`} className="text-xs font-bold text-burgundy hover:underline">{t('home.viewAll')}</Link>
              </div>
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {featured.map((product) => (
                  <li key={product.id}><ProductCard storeSlug={storeSlug} product={product} templateId={templateId} /></li>
                ))}
              </ul>
            </section>
            <BrandsSection storeSlug={storeSlug} brands={brands} heading={t('home.brands')} />
          </div>
        </div>
      </div>
    );
  }

  // 6. FOREST SIGNATURE (Natural Forest Green, Cream Beige, Bronze highlights)
  if (templateId === 'forest_signature') {
    return (
      <div className="flex flex-col gap-10">
        <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-burgundy-deep via-burgundy to-burgundy-deep text-on-primary shadow-hover">
          <div className="grid items-center gap-8 p-6 md:grid-cols-[1.1fr_1fr] md:p-10">
            <div className="grid gap-4">
              <p className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                <Leaf className="h-3.5 w-3.5" aria-hidden />
                {t('home.eyebrow')}
              </p>
              <h1 className="font-display text-3xl font-semibold leading-tight sm:text-4xl lg:text-5xl">
                {t('home.welcome', { name: store.name })}
              </h1>
              {store.tagline ? <p className="text-base text-gold">{store.tagline}</p> : null}
              <p className="max-w-xl text-sm text-on-primary/85 sm:text-base">{store.businessDescription || t('home.intro')}</p>
              {ctaGroup(
                'inline-flex min-h-[44px] items-center justify-center rounded-full bg-gold px-6 py-2.5 text-sm font-semibold text-on-accent transition hover:brightness-105',
                'inline-flex min-h-[44px] items-center justify-center rounded-full border border-on-primary/40 px-5 py-2.5 text-sm font-semibold text-on-primary transition hover:bg-white/10',
              )}
              <div className="mt-1 flex flex-wrap gap-x-5 gap-y-2 border-t border-gold/25 pt-3 text-xs text-on-primary/90">
                <span className="inline-flex items-center gap-1.5"><Leaf className="h-3.5 w-3.5 text-gold" /> Eco-Friendly Choices</span>
                <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-gold" /> Durable &amp; Long Lasting</span>
                <span className="inline-flex items-center gap-1.5"><Truck className="h-3.5 w-3.5 text-gold" /> Reliable Delivery</span>
              </div>
            </div>
            <div className="overflow-hidden rounded-xl border border-gold/40 shadow-rest">
              <HeroVisual store={store} darkOverlay />
            </div>
          </div>
        </section>

        <section aria-labelledby="categories-heading" className="grid gap-4">
          <div className="flex items-end justify-between">
            <h2 id="categories-heading" className="font-display text-2xl font-semibold text-burgundy">{t('home.categories')}</h2>
            <Link href={`${base}/category/all`} className="text-sm font-semibold text-burgundy hover:underline">{t('home.viewAll')}</Link>
          </div>
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {categories.map((cat) => (
              <li key={cat.id}>
                <Link href={`${base}/category/${cat.slug}`} className="flex h-full flex-col overflow-hidden rounded-xl border border-line bg-card shadow-xs transition hover:border-gold hover:shadow-rest">
                  {cat.imageUrl ? (
                    <RemoteImage src={cat.imageUrl} alt="" wrapperClassName="aspect-[16/9] w-full bg-cream" fallback={<span className="block aspect-[16/9] w-full bg-cream" />} />
                  ) : null}
                  <div className="p-4">
                    <p className="font-display text-lg font-medium text-ink">{cat.name}</p>
                    <p className="mt-1 text-xs text-ink-muted">{t('home.productCount', { count: cat.productCount })}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="featured-heading" className="grid gap-4">
          <div className="flex items-end justify-between">
            <h2 id="featured-heading" className="font-display text-2xl font-semibold text-burgundy">{t('home.featured')}</h2>
            <Link href={`${base}/category/all`} className="text-sm font-semibold text-burgundy hover:underline">{t('home.viewAll')}</Link>
          </div>
          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((product) => (
              <li key={product.id}><ProductCard storeSlug={storeSlug} product={product} templateId={templateId} /></li>
            ))}
          </ul>
        </section>

        <BrandsSection storeSlug={storeSlug} brands={brands} heading={t('home.brands')} />
      </div>
    );
  }

  // 7. OBSIDIAN PRESTIGE (Dark Luxury: #141414 Black, #292929 Charcoal, #D4AF37 Metallic Gold)
  if (templateId === 'obsidian_prestige') {
    return (
      <div className="flex flex-col gap-10">
        <section className="overflow-hidden rounded-2xl border border-gold/40 bg-card shadow-hover">
          <div className="grid items-center gap-8 p-6 md:grid-cols-[1.1fr_1fr] md:p-10">
            <div className="grid gap-4">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">{t('home.eyebrow')}</p>
              <h1 className="font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl lg:text-5xl">
                {t('home.welcome', { name: store.name })}
              </h1>
              {store.tagline ? <p className="text-base text-gold">{store.tagline}</p> : null}
              <p className="max-w-xl text-sm text-ink-muted sm:text-base">{store.businessDescription || t('home.intro')}</p>
              {ctaGroup(
                'inline-flex min-h-[44px] items-center justify-center rounded-full bg-gold px-6 py-2.5 text-sm font-semibold text-on-accent transition hover:brightness-110',
                'inline-flex min-h-[44px] items-center justify-center rounded-full border border-gold/50 px-5 py-2.5 text-sm font-semibold text-gold transition hover:bg-gold/10',
              )}
            </div>
            <div className="overflow-hidden rounded-xl border border-gold/40">
              <HeroVisual store={store} darkOverlay />
            </div>
          </div>
          <div className="grid grid-cols-2 divide-y divide-gold/20 border-t border-gold/25 bg-black/40 text-xs font-medium text-ink sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="flex items-center gap-2 px-4 py-3"><Award className="h-4 w-4 shrink-0 text-gold" /><span>Premium Quality</span></div>
            <div className="flex items-center gap-2 px-4 py-3"><BadgeCheck className="h-4 w-4 shrink-0 text-gold" /><span>100% Genuine Brands</span></div>
            <div className="flex items-center gap-2 px-4 py-3"><Truck className="h-4 w-4 shrink-0 text-gold" /><span>Fast &amp; Safe Delivery</span></div>
            <div className="flex items-center gap-2 px-4 py-3"><Headphones className="h-4 w-4 shrink-0 text-gold" /><span>Expert Consultation</span></div>
          </div>
        </section>

        <section aria-labelledby="categories-heading" className="grid gap-4">
          <div className="flex items-end justify-between">
            <h2 id="categories-heading" className="border-l-4 border-gold pl-3 font-display text-2xl text-gold">{t('home.categories')}</h2>
            <Link href={`${base}/category/all`} className="text-sm font-semibold text-gold hover:underline">{t('home.viewAll')}</Link>
          </div>
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {categories.map((cat) => (
              <li key={cat.id}>
                <Link href={`${base}/category/${cat.slug}`} className="flex h-full flex-col overflow-hidden rounded-xl border border-gold/30 bg-card transition hover:border-gold">
                  {cat.imageUrl ? (
                    <RemoteImage src={cat.imageUrl} alt="" wrapperClassName="aspect-[16/9] w-full bg-cream" fallback={<span className="block aspect-[16/9] w-full bg-cream" />} />
                  ) : null}
                  <div className="p-4">
                    <p className="font-display text-base text-ink">{cat.name}</p>
                    <p className="mt-1 text-xs text-ink-muted">{t('home.productCount', { count: cat.productCount })}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="featured-heading" className="grid gap-4">
          <div className="flex items-end justify-between">
            <h2 id="featured-heading" className="border-l-4 border-gold pl-3 font-display text-2xl text-gold">{t('home.featured')}</h2>
            <Link href={`${base}/category/all`} className="text-sm font-semibold text-gold hover:underline">{t('home.viewAll')}</Link>
          </div>
          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((product) => (
              <li key={product.id}><ProductCard storeSlug={storeSlug} product={product} templateId={templateId} /></li>
            ))}
          </ul>
        </section>

        <BrandsSection storeSlug={storeSlug} brands={brands} heading={t('home.brands')} />
      </div>
    );
  }

  // 8. TERRACOTTA STUDIO (Contemporary minimalist: Sand Beige, Terracotta, Espresso, soft shadows)
  return (
    <div className="flex flex-col gap-10">
      <section className="overflow-hidden rounded-2xl border border-line bg-card shadow-rest">
        <div className="grid items-center gap-8 p-6 md:grid-cols-[1.05fr_1fr] md:p-10">
          <div className="grid gap-4">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-ink-muted">{t('home.eyebrow')}</p>
            <h1 className="font-display text-4xl leading-tight text-ink sm:text-5xl">
              {t('home.welcome', { name: store.name })}
            </h1>
            {store.tagline ? <p className="text-base font-medium text-burgundy">{store.tagline}</p> : null}
            <p className="max-w-xl text-sm text-ink-muted sm:text-base">{store.businessDescription || t('home.intro')}</p>
            {ctaGroup(
              'inline-flex min-h-[44px] items-center justify-center rounded-full bg-burgundy px-6 py-2.5 text-sm font-semibold text-on-primary transition hover:brightness-105',
              'inline-flex min-h-[44px] items-center justify-center rounded-full border border-ink/25 px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-cream',
            )}
          </div>
          <div className="overflow-hidden rounded-xl border border-line">
            <HeroVisual store={store} />
          </div>
        </div>
        <div className="grid grid-cols-2 divide-y divide-line border-t border-line bg-cream/60 text-xs font-medium text-ink sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="flex items-center gap-2 px-4 py-3"><Truck className="h-4 w-4 shrink-0 text-burgundy" /><span>Fast &amp; Reliable Delivery</span></div>
          <div className="flex items-center gap-2 px-4 py-3"><BadgeCheck className="h-4 w-4 shrink-0 text-burgundy" /><span>Genuine Products</span></div>
          <div className="flex items-center gap-2 px-4 py-3"><Headphones className="h-4 w-4 shrink-0 text-burgundy" /><span>Expert Support</span></div>
          <div className="flex items-center gap-2 px-4 py-3"><ShieldCheck className="h-4 w-4 shrink-0 text-burgundy" /><span>Best Price Guarantee</span></div>
        </div>
      </section>

      <section aria-labelledby="categories-heading" className="grid gap-4">
        <div className="flex items-end justify-between">
          <h2 id="categories-heading" className="border-l-4 border-burgundy pl-3 font-display text-2xl text-ink">{t('home.categories')}</h2>
          <Link href={`${base}/category/all`} className="text-sm font-semibold text-burgundy hover:underline">{t('home.viewAll')}</Link>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {categories.map((cat) => (
            <li key={cat.id}>
              <Link href={`${base}/category/${cat.slug}`} className="flex h-full flex-col overflow-hidden rounded-xl border border-line bg-card p-3 text-center shadow-xs transition hover:border-burgundy/40 hover:shadow-rest">
                {cat.imageUrl ? (
                  <RemoteImage src={cat.imageUrl} alt="" wrapperClassName="mb-2 aspect-[4/3] w-full rounded-lg bg-cream" fallback={<span className="block aspect-[4/3] w-full rounded-lg bg-cream" />} />
                ) : null}
                <span className="font-display text-base text-ink">{cat.name}</span>
                <span className="text-xs text-ink-muted">{t('home.productCount', { count: cat.productCount })}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="featured-heading" className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="featured-heading" className="border-l-4 border-burgundy pl-3 font-display text-2xl text-ink">{t('home.featured')}</h2>
          <div className="flex flex-wrap gap-2">
            <Link href={`${base}/category/all`} className="rounded-full bg-burgundy px-3.5 py-1.5 text-xs font-semibold text-on-primary">All</Link>
            {categories.slice(0, 4).map((c) => (
              <Link key={c.id} href={`${base}/category/${c.slug}`} className="rounded-full border border-line bg-card px-3.5 py-1.5 text-xs font-medium text-ink hover:border-burgundy">
                {c.name}
              </Link>
            ))}
          </div>
        </div>
        <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((product) => (
            <li key={product.id}><ProductCard storeSlug={storeSlug} product={product} templateId={templateId} /></li>
          ))}
        </ul>
      </section>

      <BrandsSection storeSlug={storeSlug} brands={brands} heading={t('home.brands')} />
    </div>
  );
}
