import { createSupabaseServerClient } from '@/lib/supabase/server';
import { cleanSearch } from '@/lib/validation/pos';

export interface VariantHit {
  id: string;
  sku: string;
  label: string;
  productName: string;
  salePaise: number;
  gstRateBps: number;
  unitOfSale: string;
  categoryName: string | null;
  brandName: string | null;
  availableStock: number;
  imageUrl: string | null;
}

interface ProductImageRow {
  public_url: string;
  is_primary: boolean;
  sort_order: number;
}

interface VariantRow {
  id: string;
  sku: string;
  label: string;
  sale_price_paise: number;
  inventory?: { on_hand: number; reserved: number }[] | { on_hand: number; reserved: number } | null;
  products:
    | {
        name: string;
        gst_rate_bps: number;
        unit_of_sale: string;
        category_id?: string | null;
        categories?: { name: string } | { name: string }[] | null;
        brands?: { name: string } | { name: string }[] | null;
        product_images?: ProductImageRow[] | null;
      }
    | {
        name: string;
        gst_rate_bps: number;
        unit_of_sale: string;
        category_id?: string | null;
        categories?: { name: string } | { name: string }[] | null;
        brands?: { name: string } | { name: string }[] | null;
        product_images?: ProductImageRow[] | null;
      }[]
    | null;
}

const VARIANT_SELECT =
  'id, sku, label, sale_price_paise, inventory(on_hand, reserved), products!inner(name, gst_rate_bps, unit_of_sale, status, category_id, categories(name), brands(name), product_images(public_url, is_primary, sort_order))';

export function pickPrimaryImageUrl(images: ProductImageRow[] | null | undefined): string | null {
  if (!Array.isArray(images) || images.length === 0) return null;
  const sorted = [...images].sort((a, b) => {
    if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
    return (a.sort_order ?? 0) - (b.sort_order ?? 0);
  });
  return sorted[0]?.public_url ?? null;
}

function toHit(row: VariantRow): VariantHit {
  const product = Array.isArray(row.products) ? row.products[0] : row.products;
  const cat = product?.categories
    ? Array.isArray(product.categories)
      ? product.categories[0]
      : product.categories
    : null;
  const brand = product?.brands
    ? Array.isArray(product.brands)
      ? product.brands[0]
      : product.brands
    : null;
  const inv = Array.isArray(row.inventory) ? row.inventory[0] : row.inventory;
  const availableStock = inv ? Math.max(0, Number(inv.on_hand ?? 0) - Number(inv.reserved ?? 0)) : 0;

  return {
    id: row.id,
    sku: row.sku,
    label: row.label,
    productName: product?.name ?? '',
    salePaise: Number(row.sale_price_paise),
    gstRateBps: Number(product?.gst_rate_bps ?? 0),
    unitOfSale: product?.unit_of_sale ?? 'unit',
    categoryName: cat?.name ?? null,
    brandName: brand?.name ?? null,
    availableStock,
    imageUrl: pickPrimaryImageUrl(product?.product_images),
  };
}

/** Browse active variants for POS selection grid/list, optionally filtered by category. */
export async function listPosVariants(categoryId?: string): Promise<VariantHit[]> {
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from('product_variants')
    .select(VARIANT_SELECT)
    .eq('is_active', true)
    .eq('products.status', 'active')
    .limit(48);

  if (categoryId) {
    query = query.eq('products.category_id', categoryId);
  }

  const { data } = await query;
  return ((data ?? []) as unknown as VariantRow[]).map(toHit);
}

/** Active variants of active products, matched on SKU, variant label or product name. RLS limits rows to the owner's store. */
export async function searchVariants(term: string, categoryId?: string): Promise<VariantHit[]> {
  const q = cleanSearch(term);
  if (q.length < 2) return categoryId ? listPosVariants(categoryId) : [];
  const supabase = await createSupabaseServerClient();

  let skuQuery = supabase
    .from('product_variants')
    .select(VARIANT_SELECT)
    .eq('is_active', true)
    .eq('products.status', 'active')
    .or(`sku.ilike.%${q}%,label.ilike.%${q}%`)
    .limit(24);
  if (categoryId) skuQuery = skuQuery.eq('products.category_id', categoryId);

  let prodQuery = supabase.from('products').select('id').eq('status', 'active').ilike('name', `%${q}%`).limit(24);
  if (categoryId) prodQuery = prodQuery.eq('category_id', categoryId);

  const [bySku, products] = await Promise.all([skuQuery, prodQuery]);
  const productIds = ((products.data ?? []) as { id: string }[]).map((p) => p.id);
  let byProduct: VariantRow[] = [];
  if (productIds.length > 0) {
    const { data } = await supabase
      .from('product_variants')
      .select(VARIANT_SELECT)
      .eq('is_active', true)
      .eq('products.status', 'active')
      .in('product_id', productIds)
      .limit(40);
    byProduct = (data ?? []) as unknown as VariantRow[];
  }
  const hits = new Map<string, VariantHit>();
  for (const row of [...((bySku.data ?? []) as unknown as VariantRow[]), ...byProduct]) {
    if (!hits.has(row.id)) hits.set(row.id, toHit(row));
  }
  return [...hits.values()].slice(0, 36);
}

/** Barcode lookup: the SKU is the barcode. Returns a hit only when exactly one active variant matches. */
export async function findVariantBySku(sku: string): Promise<VariantHit | null> {
  const q = cleanSearch(sku);
  if (!q) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from('product_variants')
    .select(VARIANT_SELECT)
    .eq('is_active', true)
    .eq('products.status', 'active')
    .ilike('sku', q)
    .limit(2);
  const rows = (data ?? []) as unknown as VariantRow[];
  return rows.length === 1 && rows[0] ? toHit(rows[0]) : null;
}
