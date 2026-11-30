'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Suspense, useState } from 'react';
import {
  Calculator,
  Camera,
  GitCompareArrows,
  Heart,
  Home,
  LayoutGrid,
  MapPin,
  MoreHorizontal,
  PackageCheck,
  Phone,
  Ruler,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { LanguageSwitcher } from '@/components/guest/language-switcher';
import { StartNewSessionButton } from '@/components/guest/guest-session-manager';
import { ZentroLogo } from '@/components/ui/zentro-logo';
import { translate } from '@/lib/i18n/translate';
import type { Locale } from '@/lib/i18n/locales';
import type { TemplateId } from '@/lib/themes/templates';

export function SiteHeader({
  storeSlug,
  storeName,
  logoUrl,
  cartCount,
  wishlistCount = 0,
  compareCount = 0,
  locale = 'en',
  showVisualizer = false,
  showProjects = false,
  showTileCalculator = true,
  showCompare = true,
  showWishlist = true,
  showTamilLanguage = true,
  showOrders = true,
  hasOrders = false,
  ongoingOrderCount = 0,
  templateId = 'royal_heritage',
  storeCity = null,
  storeState = null,
  storePhone = null,
}: {
  storeSlug: string;
  storeName: string;
  logoUrl?: string | null;
  cartCount: number;
  wishlistCount?: number;
  compareCount?: number;
  locale?: Locale;
  showVisualizer?: boolean;
  showProjects?: boolean;
  showTileCalculator?: boolean;
  showCompare?: boolean;
  showWishlist?: boolean;
  showTamilLanguage?: boolean;
  showOrders?: boolean;
  hasOrders?: boolean;
  ongoingOrderCount?: number;
  templateId?: TemplateId;
  storeCity?: string | null;
  storeState?: string | null;
  storePhone?: string | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);
  const base = `/store/${storeSlug}`;
  const effectiveLocale: Locale = showTamilLanguage ? locale : 'en';
  const t = (key: Parameters<typeof translate>[1], vars?: Record<string, string | number>) => translate(effectiveLocale, key, vars);
  const counted = (label: string, n: number) => (n > 0 ? `${label} (${n})` : label);

  const isActive = (href: string, exact = false) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  const secondaryItems = [
    { href: `${base}/tools/tile-calculator`, label: t('nav.tileCalculator'), icon: Calculator, visible: showTileCalculator, count: 0 },
    { href: `${base}/projects`, label: t('nav.projects'), icon: Ruler, visible: showProjects, count: 0 },
    { href: `${base}/visualizer`, label: t('nav.visualizer'), icon: Camera, visible: showVisualizer, count: 0 },
    { href: `${base}/wishlist`, label: t('nav.wishlist'), icon: Heart, visible: showWishlist, count: wishlistCount },
    { href: `${base}/orders`, label: hasOrders ? (ongoingOrderCount > 0 ? 'Track Order' : 'My Orders') : 'Track Order', icon: PackageCheck, visible: showOrders, count: hasOrders ? ongoingOrderCount : 0 },
  ].filter((item) => item.visible);

  const moreActive = secondaryItems.some((item) => isActive(item.href));

  const showTopStrip = templateId !== 'royal_heritage' && (storeCity || storeState || storePhone);
  const showDesktopSearch = templateId === 'arctic_luxe' || templateId === 'urban_edge';
  const navPillMode = templateId !== 'royal_heritage';

  const navLinkClass = (active: boolean) => {
    if (!navPillMode) {
      return `hover:text-burgundy ${active ? 'font-semibold text-burgundy' : ''}`;
    }
    return active
      ? 'rounded-full bg-burgundy px-3 py-1.5 font-semibold text-on-primary transition'
      : 'rounded-full px-3 py-1.5 text-ink transition hover:bg-burgundy/10 hover:text-burgundy';
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-cream/95 backdrop-blur">
        {showTopStrip ? (
          <div className="hidden border-b border-line/50 bg-sidebar-start text-[11px] text-sidebar-text md:block">
            <div className="mx-auto flex max-w-content items-center justify-between px-6 py-1.5">
              <div className="flex items-center gap-4">
                {storeCity || storeState ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-sidebar-accent" aria-hidden />
                    {[storeCity, storeState].filter(Boolean).join(', ')}
                  </span>
                ) : null}
                {storePhone ? (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3 w-3 text-sidebar-accent" aria-hidden />
                    {storePhone}
                  </span>
                ) : null}
              </div>
              <span className="text-sidebar-text/80">{storeName}</span>
            </div>
          </div>
        ) : null}
        <div className="mx-auto flex max-w-content items-center justify-between gap-2 px-3 py-2 md:gap-4 md:px-6 md:py-3">
          <Link
            href={base}
            onClick={() => {
              window.scrollTo({ top: 0, behavior: 'smooth' });
              router.refresh();
            }}
            className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3"
          >
            {logoUrl ? (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-control border border-line bg-white/95 p-0.5 shadow-xs sm:h-10 sm:w-10 md:h-11 md:w-11 md:p-1">
                <img
                  src={logoUrl}
                  alt={`${storeName} Logo`}
                  className="h-full w-full object-contain"
                  loading="eager"
                />
              </div>
            ) : (
              <ZentroLogo size={38} alt={`${storeName} Logo`} className="rounded-control shadow-xs sm:h-10 sm:w-10 md:h-11 md:w-11" />
            )}
            <div className="flex min-w-0 flex-col">
              <span className="break-words font-display text-[13px] leading-tight text-burgundy sm:text-base md:text-lg">{storeName}</span>
              <span className="break-words text-[9.5px] font-semibold uppercase leading-tight tracking-wider text-ink-muted sm:text-[10px]">
                Powered by ZENTRO BuildMart
              </span>
            </div>
          </Link>

          {showDesktopSearch ? (
            <form action={`${base}/category/all`} method="get" className="hidden max-w-xs flex-1 items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 lg:flex">
              <Search className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden />
              <input
                type="search"
                name="q"
                placeholder="Search products..."
                className="w-full bg-transparent text-xs text-ink placeholder:text-ink-muted focus:outline-none"
              />
            </form>
          ) : null}

          <nav aria-label={t('nav.home')} className="hidden items-center gap-3 text-sm font-medium text-ink md:flex lg:gap-4">
            <Link href={`${base}/category/all`} className={navLinkClass(isActive(`${base}/category`))}>
              {t('nav.products')}
            </Link>
            {showTileCalculator ? (
              <Link href={`${base}/tools/tile-calculator`} className={navLinkClass(isActive(`${base}/tools/tile-calculator`))}>
                {t('nav.tileCalculator')}
              </Link>
            ) : null}
            {showCompare ? (
              <Link href={`${base}/compare`} className={navLinkClass(isActive(`${base}/compare`))}>
                {counted(t('nav.compare'), compareCount)}
              </Link>
            ) : null}
            {showVisualizer ? (
              <Link href={`${base}/visualizer`} className={navLinkClass(isActive(`${base}/visualizer`))}>
                {t('nav.visualizer')}
              </Link>
            ) : null}
            {showProjects ? (
              <Link href={`${base}/projects`} className={navLinkClass(isActive(`${base}/projects`))}>
                {t('nav.projects')}
              </Link>
            ) : null}
            {showOrders ? (
              <Link href={`${base}/orders`} className={navLinkClass(isActive(`${base}/orders`))}>
                {hasOrders ? (ongoingOrderCount > 0 ? `Track Order (${ongoingOrderCount})` : 'My Orders') : 'Track Order'}
              </Link>
            ) : null}
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <div className="hidden lg:block">
              <StartNewSessionButton storeSlug={storeSlug} variant="pill" />
            </div>
            {showTamilLanguage ? (
              <Suspense fallback={null}>
                <LanguageSwitcher current={effectiveLocale} />
              </Suspense>
            ) : null}
            {showWishlist ? (
              <Link
                href={`${base}/wishlist`}
                aria-label={counted(t('nav.wishlist'), wishlistCount)}
                className={`relative inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-control p-1.5 hover:bg-card md:min-h-[44px] md:min-w-[44px] md:p-2 ${
                  isActive(`${base}/wishlist`) ? 'text-burgundy' : 'text-ink'
                }`}
              >
                <Heart className="h-5 w-5" aria-hidden />
                {wishlistCount > 0 ? (
                  <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-burgundy px-1 text-[11px] font-semibold text-cream">
                    {wishlistCount}
                  </span>
                ) : null}
              </Link>
            ) : null}
            {/* Desktop header Cart only; on mobile, Cart lives in the bottom navigation bar to avoid duplicate Cart icons. */}
            {showOrders ? (
              <Link
                href={`${base}/cart`}
                aria-label={counted(t('nav.cart'), cartCount)}
                className={`relative hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-control p-2 hover:bg-card md:inline-flex ${
                  isActive(`${base}/cart`) ? 'text-burgundy' : 'text-ink'
                }`}
              >
                <ShoppingBag className="h-5 w-5" aria-hidden />
                {cartCount > 0 ? (
                  <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-burgundy px-1 text-[11px] font-semibold text-cream">
                    {cartCount}
                  </span>
                ) : null}
              </Link>
            ) : null}
          </div>
        </div>
      </header>

      {/* Mobile "More" drawer for additional enabled storefront features */}
      {moreOpen ? (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="More storefront features">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMoreOpen(false)}
            className="absolute inset-0 bg-black/40 backdrop-blur-[1px]"
          />
          <div className="absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-line bg-card p-5 pb-[calc(env(safe-area-inset-bottom)+4.5rem)] shadow-hover">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-display text-lg text-burgundy">Storefront Features</p>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-control text-ink-muted hover:bg-cream hover:text-burgundy"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {secondaryItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    className={`flex min-h-[48px] items-center gap-2.5 rounded-card border px-3.5 py-3 text-sm font-medium transition ${
                      active
                        ? 'border-burgundy bg-burgundy/10 text-burgundy font-semibold'
                        : 'border-line bg-cream/60 text-ink hover:border-burgundy/40'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden />
                    <span className="truncate">{item.count > 0 ? `${item.label} (${item.count})` : item.label}</span>
                  </Link>
                );
              })}
            </div>
            <div className="mt-3 border-t border-line pt-3">
              <StartNewSessionButton storeSlug={storeSlug} onAfterReset={() => setMoreOpen(false)} />
            </div>
          </div>
        </div>
      ) : null}

      {/* Mobile bottom navigation: single Cart icon, Compare included, no unwanted Orders link. */}
      <nav
        aria-label={t('nav.open')}
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] text-[11px] font-medium text-ink-muted backdrop-blur md:hidden"
      >
        <Link
          href={base}
          onClick={() => setMoreOpen(false)}
          className={`flex min-h-[54px] flex-col items-center justify-center gap-1 px-1 py-2 hover:text-burgundy ${
            isActive(base, true) ? 'font-semibold text-burgundy' : ''
          }`}
        >
          <Home className="h-5 w-5 shrink-0" aria-hidden />
          <span className="max-w-full truncate">{t('nav.home')}</span>
        </Link>
        <Link
          href={`${base}/category/all`}
          onClick={() => setMoreOpen(false)}
          className={`flex min-h-[54px] flex-col items-center justify-center gap-1 px-1 py-2 hover:text-burgundy ${
            isActive(`${base}/category`) ? 'font-semibold text-burgundy' : ''
          }`}
        >
          <LayoutGrid className="h-5 w-5 shrink-0" aria-hidden />
          <span className="max-w-full truncate">{t('nav.products')}</span>
        </Link>
        {showCompare ? (
          <Link
            href={`${base}/compare`}
            onClick={() => setMoreOpen(false)}
            aria-label={counted(t('nav.compare'), compareCount)}
            className={`relative flex min-h-[54px] flex-col items-center justify-center gap-1 px-1 py-2 hover:text-burgundy ${
              isActive(`${base}/compare`) ? 'font-semibold text-burgundy' : ''
            }`}
          >
            <GitCompareArrows className="h-5 w-5 shrink-0" aria-hidden />
            {compareCount > 0 ? (
              <span className="absolute right-[22%] top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-on-accent">
                {compareCount}
              </span>
            ) : null}
            <span className="max-w-full truncate">{t('nav.compare')}</span>
          </Link>
        ) : null}
        {showOrders ? (
          <Link
            href={`${base}/cart`}
            onClick={() => setMoreOpen(false)}
            aria-label={counted(t('nav.cart'), cartCount)}
            className={`relative flex min-h-[54px] flex-col items-center justify-center gap-1 px-1 py-2 hover:text-burgundy ${
              isActive(`${base}/cart`) ? 'font-semibold text-burgundy' : ''
            }`}
          >
            <ShoppingBag className="h-5 w-5 shrink-0" aria-hidden />
            {cartCount > 0 ? (
              <span className="absolute right-[22%] top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-burgundy px-1 text-[10px] font-semibold text-on-primary">
                {cartCount}
              </span>
            ) : null}
            <span className="max-w-full truncate">{t('nav.cart')}</span>
          </Link>
        ) : null}
        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          aria-expanded={moreOpen}
          className={`flex min-h-[54px] flex-col items-center justify-center gap-1 px-1 py-2 hover:text-burgundy ${
            moreOpen || moreActive ? 'font-semibold text-burgundy' : ''
          }`}
        >
          <MoreHorizontal className="h-5 w-5 shrink-0" aria-hidden />
          <span className="max-w-full truncate">More</span>
        </button>
      </nav>
    </>
  );
}
