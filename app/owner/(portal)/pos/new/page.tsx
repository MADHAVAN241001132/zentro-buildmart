import Link from 'next/link';
import { Package } from 'lucide-react';
import { PageHeader } from '@/components/owner/page-header';
import { Button } from '@/components/ui/button';
import { formatINR } from '@/lib/money';
import { requireOwnerPermission } from '@/lib/services/owner';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { listPosVariants, searchVariants } from '@/lib/services/pos';
import { addVariantAction } from '../actions';
import { ScanForm } from '../scan-form';

export const dynamic = 'force-dynamic';

export default async function NewBillPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; error?: string }>;
}) {
  const owner = await requireOwnerPermission('pos_billing');
  const sp = await searchParams;
  const q = (sp.q ?? '').slice(0, 60);
  const categoryId = sp.category?.trim() || '';

  const supabase = await createSupabaseServerClient();
  const [{ data: categories }, hits] = await Promise.all([
    supabase.from('categories').select('id, name').eq('store_id', owner.storeId).order('sort_order'),
    q.trim() ? searchVariants(q, categoryId || undefined) : listPosVariants(categoryId || undefined),
  ]);

  return (
    <div className="grid min-w-0 gap-6">
      <PageHeader
        eyebrow="Point of sale"
        title="New bill"
        description="Scan a SKU or select a product below to start a bill. The bill is held until you place it."
      />
      <ScanForm billId="new" />

      <form method="get" className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search by product name, SKU or variant"
          className="w-full min-w-0 rounded-control border border-line bg-card px-3 py-2 text-sm sm:flex-1"
        />
        <select
          name="category"
          defaultValue={categoryId}
          aria-label="Filter by category"
          className="w-full min-w-0 rounded-control border border-line bg-card px-3 py-2 text-sm sm:w-auto"
        >
          <option value="">All categories</option>
          {(categories ?? []).map((c) => (
            <option key={c.id as string} value={c.id as string}>
              {c.name as string}
            </option>
          ))}
        </select>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="secondary" className="flex-1 sm:flex-none">Filter</Button>
          {q || categoryId ? (
            <Link href="/owner/pos/new" className="inline-flex items-center justify-center rounded-control border border-line px-3 py-2 text-sm text-ink-muted hover:bg-cream">
              Reset
            </Link>
          ) : null}
        </div>
      </form>

      {sp.error ? <p role="alert" className="text-sm text-danger">{sp.error}</p> : null}

      {hits.length === 0 ? (
        <p className="rounded-card border border-dashed border-line bg-card px-6 py-8 text-center text-sm text-ink-muted">
          No active products match the current search or category filter.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {hits.map((hit) => (
            <li
              key={hit.id}
              className="flex flex-col justify-between gap-3 rounded-card border border-line bg-card p-3.5 shadow-xs"
            >
              <div className="flex items-start gap-3">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-control border border-line bg-cream/60 flex items-center justify-center">
                  {hit.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={hit.imageUrl}
                      alt={hit.productName}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Package className="h-6 w-6 text-ink-muted" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-semibold text-ink">{hit.productName}</p>
                  <p className="mt-0.5 text-xs text-ink-muted truncate">{hit.label}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-ink-muted">SKU: {hit.sku}</p>
                  <p className="mt-0.5 text-[11px] text-ink-muted truncate">
                    {[hit.categoryName, hit.brandName].filter(Boolean).join(' · ') || 'General'}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-line pt-2.5">
                <div>
                  <p className="text-sm font-bold text-burgundy">
                    {formatINR(hit.salePaise)} <span className="text-[11px] font-normal text-ink-muted">/ {hit.unitOfSale}</span>
                  </p>
                  <p className={`text-[11px] font-medium ${hit.availableStock > 0 ? 'text-emerald-700' : 'text-danger'}`}>
                    {hit.availableStock > 0 ? `${hit.availableStock} ${hit.unitOfSale} available` : 'Out of stock'}
                  </p>
                </div>
                <form action={addVariantAction}>
                  <input type="hidden" name="billId" value="new" />
                  <input type="hidden" name="variantId" value={hit.id} />
                  <Button type="submit" variant="secondary" className="min-h-[36px] px-3 text-xs">
                    Add to Bill
                  </Button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
