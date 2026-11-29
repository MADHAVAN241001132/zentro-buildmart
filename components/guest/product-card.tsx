import Link from 'next/link';
import { formatINR } from '@/lib/money';
import { currentLocale } from '@/lib/i18n/server';
import { createTranslator } from '@/lib/i18n/translate';
import type { ProductSummary } from '@/lib/services/storefront';
import type { TemplateId } from '@/lib/themes/templates';
import { ProductImage } from './product-image';
import { AddToCartForm } from './add-to-cart-form';
import { ListToggle } from './list-toggle';

export async function ProductCard({
  storeSlug,
  product,
  templateId = 'royal_heritage',
}: {
  storeSlug: string;
  product: ProductSummary;
  templateId?: TemplateId;
}) {
  const t = createTranslator(await currentLocale());
  const price = product.defaultVariant;
  const href = `/store/${storeSlug}/product/${product.slug}`;
  const cardRadius =
    templateId === 'amethyst_royale' || templateId === 'coastal_atelier' || templateId === 'terracotta_studio'
      ? 'rounded-2xl'
      : 'rounded-card';
  const cardBorder =
    templateId === 'obsidian_prestige'
      ? 'border-gold/30 hover:border-gold'
      : templateId === 'urban_edge'
        ? 'border-line hover:border-burgundy'
        : 'border-line';
  const badgeLabel =
    templateId === 'urban_edge' || templateId === 'arctic_luxe'
      ? product.isBestSeller
        ? 'Bestseller'
        : product.isSpecialOffer
          ? 'Offer'
          : product.isNewArrival
            ? 'New'
            : null
      : null;

  return (
    <article className={`flex flex-col overflow-hidden border bg-card shadow-rest transition hover:shadow-hover ${cardRadius} ${cardBorder}`}>
      <div className="relative">
        <Link href={href} tabIndex={-1} aria-hidden>
          <ProductImage src={product.imageUrl} alt={product.name} category={product.categoryName} />
        </Link>
        {badgeLabel ? (
          <span className="absolute right-3 top-3 rounded-full bg-gold px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-on-accent shadow-xs">
            {badgeLabel}
          </span>
        ) : null}
        <span
          className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${
            product.inStock ? 'bg-success/90 text-white' : 'bg-ink-muted/90 text-white'
          }`}
        >
          {product.inStock ? t('common.inStock') : t('common.outOfStock')}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        {product.brand ? <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-gold">{product.brand}</p> : null}
        <h3 className="font-display text-lg leading-snug text-ink">
          <Link href={href} className="hover:text-burgundy">{product.name}</Link>
        </h3>
        {price?.sizeLabel ? <p className="text-sm text-ink-muted">{price.sizeLabel}</p> : null}
        {price ? (
          <p className="mt-auto pt-2 text-xl font-semibold text-ink">
            {formatINR(price.salePricePaise)}
            <span className="ml-1 text-sm font-normal text-ink-muted">/ {price.priceUnit}</span>
          </p>
        ) : null}
        {price && product.inStock ? (
          <AddToCartForm storeSlug={storeSlug} variantId={price.id} />
        ) : (
          <Link href={href} className="rounded-control border border-line py-2.5 text-center text-sm font-semibold text-burgundy">
            {t('common.viewDetails')}
          </Link>
        )}
        <div className="grid grid-cols-2 gap-2">
          <ListToggle storeSlug={storeSlug} productId={product.id} kind="wishlist" />
          <ListToggle storeSlug={storeSlug} productId={product.id} kind="compare" />
        </div>
      </div>
    </article>
  );
}
