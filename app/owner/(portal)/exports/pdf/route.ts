import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isFeatureEnabled } from '@/lib/services/entitlements';
import { requireOwner, routeDeniedResponse } from '@/lib/services/owner';
import { getStoreEntitlementSnapshot } from '@/lib/services/addons-and-limits';
import { fetchProductImageForPdf, loadStorePdfBranding } from '@/lib/exports/store-branding';
import {
  renderProductCataloguePdf,
  renderTabularPdf,
  type PdfSummaryItem,
  type PdfTableColumn,
  type ProductCataloguePdfCard,
} from '@/lib/exports/tabular-pdf';
import { formatPlainInr } from '@/lib/invoices/invoice-math';
import { formatIST } from '@/lib/format-ist';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function safeSlug(name: string): string {
  return (
    name
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'Store'
  );
}

export async function GET(request: Request) {
  let owner;
  try {
    owner = await requireOwner();
  } catch (error) {
    return routeDeniedResponse(error);
  }

  const [hasPdf, hasReports] = await Promise.all([
    isFeatureEnabled(owner.storeId, 'pdf_exports'),
    isFeatureEnabled(owner.storeId, 'reports'),
  ]);
  if (!hasPdf && !hasReports) {
    return NextResponse.json({ error: 'PDF exports are not enabled on your current plan.' }, { status: 403 });
  }

  const url = new URL(request.url);
  const rawMod = url.searchParams.get('module') ?? 'products';
  const mod = rawMod === 'catalogue' ? 'products' : rawMod;
  const scope = url.searchParams.get('scope') === 'all' ? 'all' : 'filtered';
  const includeImages = url.searchParams.get('includeImages') === '1';
  const includeSku = url.searchParams.get('includeSku') !== '0';
  const includeCategory = url.searchParams.get('includeCategory') !== '0';
  const includeBrand = url.searchParams.get('includeBrand') !== '0';
  const includeSellingPrice = url.searchParams.get('includeSellingPrice') !== '0';
  const includePurchasePrice = url.searchParams.get('includePurchasePrice') === '1';
  const includeStock = url.searchParams.get('includeStock') !== '0';
  const includeDescription = url.searchParams.get('includeDescription') === '1';
  const includeVariants = url.searchParams.get('includeVariants') !== '0';
  const includeContact = url.searchParams.get('includeContact') !== '0';
  const orientation = url.searchParams.get('orientation') === 'portrait' ? 'portrait' : 'landscape';
  const disposition = url.searchParams.get('mode') === 'preview' ? 'inline' : 'attachment';

  const supabase = await createSupabaseServerClient();
  const branding = await loadStorePdfBranding(owner.storeId, owner.storeName);
  const storeHeader = { ...branding, includeContact };
  const generatedAt = formatIST(new Date().toISOString());
  const dateStamp = new Date().toISOString().slice(0, 10);
  const storeSlug = safeSlug(branding.storeName);

  const rawCategory = scope === 'filtered' ? url.searchParams.get('category')?.trim() || '' : '';
  const rawBrand = scope === 'filtered' ? url.searchParams.get('brand')?.trim() || '' : '';
  const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

  let categoryId = rawCategory && isUuid(rawCategory) ? rawCategory : '';
  if (rawCategory && !categoryId) {
    const { data: catRow } = await supabase.from('categories').select('id').eq('store_id', owner.storeId).eq('slug', rawCategory).maybeSingle();
    categoryId = (catRow?.id as string | undefined) ?? '';
  }
  let brandId = rawBrand && isUuid(rawBrand) ? rawBrand : '';
  if (rawBrand && !brandId) {
    const { data: brandRow } = await supabase.from('brands').select('id').eq('store_id', owner.storeId).eq('slug', rawBrand).maybeSingle();
    brandId = (brandRow?.id as string | undefined) ?? '';
  }

  let pdfBytes: Uint8Array;
  let filename = `${storeSlug}_${mod}_${dateStamp}.pdf`;

  if (mod === 'products') {
    const q = scope === 'filtered' ? url.searchParams.get('q')?.trim() || '' : '';
    const status = scope === 'filtered' ? url.searchParams.get('status')?.trim() || '' : '';

    let query = supabase
      .from('products')
      .select(
        'sku, name, description, status, gst_rate_bps, unit_of_sale, categories(name), brands(name), product_variants(label, sale_price_paise, cost_price_paise, is_default, inventory(on_hand, reserved)), product_images(public_url, is_primary, sort_order)',
      )
      .eq('store_id', owner.storeId)
      .order('name', { ascending: true })
      .limit(includeImages ? 120 : 500);

    if (q) query = query.textSearch('search_tsv', q, { config: 'simple', type: 'websearch' });
    if (categoryId) query = query.eq('category_id', categoryId);
    if (brandId) query = query.eq('brand_id', brandId);
    if (status) query = query.eq('status', status);

    const { data } = await query;
    const list = data ?? [];

    if (includeImages) {
      const items: ProductCataloguePdfCard[] = await Promise.all(
        list.map(async (p) => {
          const cat = Array.isArray(p.categories) ? p.categories[0] : p.categories;
          const br = Array.isArray(p.brands) ? p.brands[0] : p.brands;
          const variants = Array.isArray(p.product_variants) ? p.product_variants : [];
          const defVar = variants.find((v: { is_default?: boolean }) => v.is_default) ?? variants[0];
          const salePaise = Number((defVar as { sale_price_paise?: number } | undefined)?.sale_price_paise ?? 0);
          const costPaise = Number((defVar as { cost_price_paise?: number } | undefined)?.cost_price_paise ?? 0);

          let totalAvail = 0;
          for (const v of variants) {
            const invRaw = (v as { inventory?: { on_hand: number; reserved: number }[] | { on_hand: number; reserved: number } | null }).inventory;
            const inv = Array.isArray(invRaw) ? invRaw[0] : invRaw;
            if (inv) totalAvail += Math.max(0, Number(inv.on_hand ?? 0) - Number(inv.reserved ?? 0));
          }

          const imgs = Array.isArray(p.product_images) ? p.product_images : [];
          const sortedImgs = [...imgs].sort((a: { is_primary?: boolean; sort_order?: number }, b: { is_primary?: boolean; sort_order?: number }) =>
            a.is_primary === b.is_primary ? (a.sort_order ?? 0) - (b.sort_order ?? 0) : a.is_primary ? -1 : 1,
          );
          const primaryUrl = (sortedImgs[0] as { public_url?: string } | undefined)?.public_url ?? null;
          const embeddedImg = await fetchProductImageForPdf(primaryUrl);

          const variantLabels = variants
            .map((v: { label?: string }) => v.label)
            .filter(Boolean)
            .slice(0, 4)
            .join(', ');

          return {
            name: String(p.name ?? ''),
            sku: includeSku ? String(p.sku ?? '') : undefined,
            category: includeCategory ? String((cat as { name?: string } | null)?.name ?? '') || undefined : undefined,
            brand: includeBrand ? String((br as { name?: string } | null)?.name ?? '') || undefined : undefined,
            sellingPrice: includeSellingPrice ? `Rs. ${formatPlainInr(salePaise)}` : undefined,
            purchasePrice: includePurchasePrice ? `Rs. ${formatPlainInr(costPaise)}` : undefined,
            stockText: includeStock ? `${totalAvail} ${String(p.unit_of_sale ?? 'unit')}` : undefined,
            unit: String(p.unit_of_sale ?? ''),
            description: includeDescription ? String(p.description ?? '') || undefined : undefined,
            variantsText: includeVariants && variantLabels ? variantLabels : undefined,
            image: embeddedImg,
          };
        }),
      );

      pdfBytes = await renderProductCataloguePdf({
        store: storeHeader,
        title: 'Product Catalogue',
        subtitle: `${items.length} products`,
        generatedAt,
        orientation,
        items,
      });
      filename = `${storeSlug}_Product_Catalogue_With_Images_${dateStamp}.pdf`;
    } else {
      const columns: PdfTableColumn[] = [];
      if (includeSku) columns.push({ header: 'SKU', widthRatio: 1.1 });
      columns.push({ header: 'Product Name', widthRatio: 2.6 });
      if (includeCategory) columns.push({ header: 'Category', widthRatio: 1.4 });
      if (includeBrand) columns.push({ header: 'Brand', widthRatio: 1.3 });
      if (includeSellingPrice) columns.push({ header: 'Price (Rs.)', widthRatio: 1.2, align: 'right' });
      if (includePurchasePrice) columns.push({ header: 'Cost (Rs.)', widthRatio: 1.1, align: 'right' });
      if (includeStock) columns.push({ header: 'Stock', widthRatio: 1.0, align: 'right' });
      columns.push({ header: 'GST %', widthRatio: 0.7, align: 'right' });

      const rows = list.map((p) => {
        const cat = Array.isArray(p.categories) ? p.categories[0] : p.categories;
        const br = Array.isArray(p.brands) ? p.brands[0] : p.brands;
        const variants = Array.isArray(p.product_variants) ? p.product_variants : [];
        const defVar = variants.find((v: { is_default?: boolean }) => v.is_default) ?? variants[0];
        const salePaise = Number((defVar as { sale_price_paise?: number } | undefined)?.sale_price_paise ?? 0);
        const costPaise = Number((defVar as { cost_price_paise?: number } | undefined)?.cost_price_paise ?? 0);
        let totalAvail = 0;
        for (const v of variants) {
          const invRaw = (v as { inventory?: { on_hand: number; reserved: number }[] | { on_hand: number; reserved: number } | null }).inventory;
          const inv = Array.isArray(invRaw) ? invRaw[0] : invRaw;
          if (inv) totalAvail += Math.max(0, Number(inv.on_hand ?? 0) - Number(inv.reserved ?? 0));
        }

        const r: string[] = [];
        if (includeSku) r.push(String(p.sku ?? ''));
        r.push(String(p.name ?? ''));
        if (includeCategory) r.push(String((cat as { name?: string } | null)?.name ?? '-'));
        if (includeBrand) r.push(String((br as { name?: string } | null)?.name ?? '-'));
        if (includeSellingPrice) r.push(`Rs. ${formatPlainInr(salePaise)}`);
        if (includePurchasePrice) r.push(`Rs. ${formatPlainInr(costPaise)}`);
        if (includeStock) r.push(`${totalAvail} ${String(p.unit_of_sale ?? '')}`);
        r.push(`${(Number(p.gst_rate_bps ?? 0) / 100).toFixed(0)}%`);
        return r;
      });

      pdfBytes = await renderTabularPdf({
        storeName: branding.storeName,
        store: storeHeader,
        title: 'Product Catalogue',
        subtitle: `${rows.length} products`,
        generatedAt,
        orientation,
        columns,
        rows,
      });
      filename = `${storeSlug}_Product_Catalogue_${dateStamp}.pdf`;
    }
  } else if (mod === 'inventory') {
    const { data } = await supabase
      .from('inventory')
      .select(
        'on_hand, reserved, reorder_level, product_variants(sku, label, cost_price_paise, sale_price_paise, products(name, unit_of_sale, categories(name), brands(name), product_images(public_url, is_primary, sort_order)))',
      )
      .eq('store_id', owner.storeId)
      .limit(includeImages ? 120 : 500);

    const list = data ?? [];
    let totalOnHand = 0;
    let totalReserved = 0;
    let totalValuationPaise = 0;
    let lowCount = 0;
    let outCount = 0;

    for (const inv of list) {
      const onHand = Number(inv.on_hand ?? 0);
      const reserved = Number(inv.reserved ?? 0);
      const avail = Math.max(0, onHand - reserved);
      const reorder = Number(inv.reorder_level ?? 0);
      const pv = Array.isArray(inv.product_variants) ? inv.product_variants[0] : inv.product_variants;
      const cost = Number((pv as { cost_price_paise?: number } | null)?.cost_price_paise ?? 0);

      totalOnHand += avail;
      totalReserved += reserved;
      totalValuationPaise += onHand * cost;
      if (avail === 0) outCount += 1;
      else if (avail <= reorder) lowCount += 1;
    }

    const summary: PdfSummaryItem[] = [
      { label: 'Tracked SKUs', value: String(list.length) },
      { label: 'Available Units', value: String(totalOnHand) },
      { label: 'Reserved Units', value: String(totalReserved) },
      { label: 'Valuation (Cost)', value: `Rs. ${formatPlainInr(totalValuationPaise)}` },
      { label: 'Low Stock', value: String(lowCount) },
      { label: 'Out of Stock', value: String(outCount) },
    ];

    if (includeImages) {
      const items: ProductCataloguePdfCard[] = await Promise.all(
        list.map(async (inv) => {
          const pv = Array.isArray(inv.product_variants) ? inv.product_variants[0] : inv.product_variants;
          const prod = pv && typeof pv === 'object' && 'products' in pv
            ? (Array.isArray(pv.products) ? pv.products[0] : pv.products)
            : null;
          const pObj = prod as {
            name?: string;
            unit_of_sale?: string;
            categories?: { name?: string } | { name?: string }[] | null;
            brands?: { name?: string } | { name?: string }[] | null;
            product_images?: { public_url?: string; is_primary?: boolean; sort_order?: number }[];
          } | null;
          const cat = pObj?.categories ? (Array.isArray(pObj.categories) ? pObj.categories[0] : pObj.categories) : null;
          const br = pObj?.brands ? (Array.isArray(pObj.brands) ? pObj.brands[0] : pObj.brands) : null;
          const imgs = [...(pObj?.product_images ?? [])].sort((a, b) =>
            a.is_primary === b.is_primary ? (a.sort_order ?? 0) - (b.sort_order ?? 0) : a.is_primary ? -1 : 1,
          );
          const embeddedImg = await fetchProductImageForPdf(imgs[0]?.public_url ?? null);
          const onHand = Number(inv.on_hand ?? 0);
          const reserved = Number(inv.reserved ?? 0);
          const avail = Math.max(0, onHand - reserved);
          const sale = Number((pv as { sale_price_paise?: number } | null)?.sale_price_paise ?? 0);
          const cost = Number((pv as { cost_price_paise?: number } | null)?.cost_price_paise ?? 0);

          return {
            name: String(pObj?.name ?? '-'),
            sku: String((pv as { sku?: string } | null)?.sku ?? '-'),
            category: cat?.name,
            brand: br?.name,
            sellingPrice: includeSellingPrice ? `Rs. ${formatPlainInr(sale)}` : undefined,
            purchasePrice: includePurchasePrice ? `Rs. ${formatPlainInr(cost)}` : undefined,
            stockText: `${avail} avail / ${reserved} res (Reorder ${Number(inv.reorder_level ?? 0)})`,
            unit: String(pObj?.unit_of_sale ?? 'unit'),
            variantsText: String((pv as { label?: string } | null)?.label ?? 'Default'),
            image: embeddedImg,
          };
        }),
      );

      pdfBytes = await renderProductCataloguePdf({
        store: storeHeader,
        title: 'Inventory Report',
        subtitle: `${items.length} stock items`,
        generatedAt,
        orientation,
        items,
      });
      filename = `${storeSlug}_Inventory_With_Images_${dateStamp}.pdf`;
    } else {
      const columns: PdfTableColumn[] = [
        { header: 'SKU', widthRatio: 1.2 },
        { header: 'Product', widthRatio: 2.3 },
        { header: 'Variant', widthRatio: 1.4 },
        { header: 'Available', widthRatio: 0.9, align: 'right' },
        { header: 'Reserved', widthRatio: 0.9, align: 'right' },
        { header: 'Reorder', widthRatio: 0.9, align: 'right' },
        ...(includeSellingPrice ? [{ header: 'Price', widthRatio: 1.1, align: 'right' as const }] : []),
        { header: 'Status', widthRatio: 1.0 },
      ];
      const rows = list.map((inv) => {
        const pv = Array.isArray(inv.product_variants) ? inv.product_variants[0] : inv.product_variants;
        const prod = pv && typeof pv === 'object' && 'products' in pv
          ? (Array.isArray(pv.products) ? pv.products[0] : pv.products)
          : null;
        const onHand = Number(inv.on_hand ?? 0);
        const reserved = Number(inv.reserved ?? 0);
        const avail = Math.max(0, onHand - reserved);
        const reorder = Number(inv.reorder_level ?? 0);
        const status = avail === 0 ? 'Out of Stock' : avail <= reorder ? 'Low Stock' : 'In Stock';
        const sale = Number((pv as { sale_price_paise?: number } | null)?.sale_price_paise ?? 0);

        return [
          String((pv as { sku?: string } | null)?.sku ?? '-'),
          String((prod as { name?: string } | null)?.name ?? '-'),
          String((pv as { label?: string } | null)?.label ?? 'Default'),
          String(avail),
          String(reserved),
          String(reorder),
          ...(includeSellingPrice ? [`Rs. ${formatPlainInr(sale)}`] : []),
          status,
        ];
      });

      pdfBytes = await renderTabularPdf({
        storeName: branding.storeName,
        store: storeHeader,
        title: 'Inventory Report',
        subtitle: `${rows.length} stock items`,
        generatedAt,
        orientation,
        summary,
        columns,
        rows,
      });
      filename = `${storeSlug}_Inventory_Report_${dateStamp}.pdf`;
    }
  } else if (mod === 'orders') {
    const { data } = await supabase
      .from('orders')
      .select('order_number, order_status, payment_status, payment_method, total_paise, created_at, customer_name')
      .eq('store_id', owner.storeId)
      .order('created_at', { ascending: false })
      .limit(400);

    const rows = (data ?? []).map((o) => [
      String(o.order_number ?? ''),
      String(o.customer_name ?? 'Walk-in'),
      String(o.payment_method ?? ''),
      String(o.order_status ?? ''),
      String(o.payment_status ?? ''),
      `Rs. ${formatPlainInr(Number(o.total_paise ?? 0))}`,
      formatIST(String(o.created_at)),
    ]);

    pdfBytes = await renderTabularPdf({
      storeName: branding.storeName,
      store: storeHeader,
      title: 'Orders Register',
      subtitle: `${rows.length} orders`,
      generatedAt,
      orientation,
      columns: [
        { header: 'Order #', widthRatio: 1.4 },
        { header: 'Customer', widthRatio: 2.0 },
        { header: 'Method', widthRatio: 1.0 },
        { header: 'Order Status', widthRatio: 1.3 },
        { header: 'Payment', widthRatio: 1.2 },
        { header: 'Total (Rs.)', widthRatio: 1.3, align: 'right' },
        { header: 'Date', widthRatio: 1.5 },
      ],
      rows,
    });
    filename = `${storeSlug}_Orders_Report_${dateStamp}.pdf`;
  } else if (mod === 'customers') {
    const { data } = await supabase
      .from('customers')
      .select('full_name, mobile, is_credit_approved, credit_limit_paise, created_at')
      .eq('store_id', owner.storeId)
      .order('full_name', { ascending: true })
      .limit(500);

    const rows = (data ?? []).map((c) => [
      String(c.full_name ?? ''),
      String(c.mobile ?? '-'),
      c.is_credit_approved ? 'Approved' : 'No',
      `Rs. ${formatPlainInr(Number(c.credit_limit_paise ?? 0))}`,
      formatIST(String(c.created_at)),
    ]);

    pdfBytes = await renderTabularPdf({
      storeName: branding.storeName,
      store: storeHeader,
      title: 'Customers Directory',
      subtitle: `${rows.length} customers`,
      generatedAt,
      orientation,
      columns: [
        { header: 'Customer Name', widthRatio: 2.5 },
        { header: 'Mobile', widthRatio: 1.4 },
        { header: 'Credit Approved', widthRatio: 1.2 },
        { header: 'Credit Limit', widthRatio: 1.4, align: 'right' },
        { header: 'Added On', widthRatio: 1.6 },
      ],
      rows,
    });
    filename = `${storeSlug}_Customers_Report_${dateStamp}.pdf`;
  } else if (mod === 'suppliers') {
    const { data } = await supabase
      .from('suppliers')
      .select('name, phone, gstin, payment_terms_days, is_active')
      .eq('store_id', owner.storeId)
      .order('name', { ascending: true })
      .limit(400);

    const rows = (data ?? []).map((s) => [
      String(s.name ?? ''),
      String(s.phone ?? '-'),
      String(s.gstin ?? '-'),
      String(s.payment_terms_days ?? 0),
      s.is_active ? 'Active' : 'Inactive',
    ]);

    pdfBytes = await renderTabularPdf({
      storeName: branding.storeName,
      store: storeHeader,
      title: 'Suppliers Directory',
      subtitle: `${rows.length} suppliers`,
      generatedAt,
      orientation,
      columns: [
        { header: 'Supplier', widthRatio: 2.5 },
        { header: 'Phone', widthRatio: 1.4 },
        { header: 'GSTIN', widthRatio: 1.8 },
        { header: 'Terms (Days)', widthRatio: 1.1, align: 'right' },
        { header: 'Status', widthRatio: 1.0 },
      ],
      rows,
    });
    filename = `${storeSlug}_Suppliers_Report_${dateStamp}.pdf`;
  } else if (mod === 'usage') {
    const snapshot = await getStoreEntitlementSnapshot(owner.storeId);
    const rows = (snapshot?.resources ?? []).map((m) => [
      m.definition.label,
      m.unlimited ? 'Unlimited' : String(m.baseLimit ?? 0),
      m.additionalCapacity > 0 ? `+${m.additionalCapacity}` : '0',
      m.unlimited ? 'Unlimited' : String(m.effectiveLimit ?? 0),
      String(m.used),
      m.unlimited ? 'Unlimited' : String(m.remaining ?? 0),
      m.statusLabel,
    ]);

    pdfBytes = await renderTabularPdf({
      storeName: branding.storeName,
      store: storeHeader,
      title: 'Usage & Limits Report',
      subtitle: `${snapshot?.currentPlan?.name ?? 'Current'} Plan`,
      generatedAt,
      orientation,
      columns: [
        { header: 'Resource', widthRatio: 2.2 },
        { header: 'Base Limit', widthRatio: 1.0, align: 'right' },
        { header: 'Add-on', widthRatio: 0.9, align: 'right' },
        { header: 'Effective', widthRatio: 1.0, align: 'right' },
        { header: 'Used', widthRatio: 0.9, align: 'right' },
        { header: 'Remaining', widthRatio: 1.0, align: 'right' },
        { header: 'Status', widthRatio: 1.2 },
      ],
      rows,
    });
    filename = `${storeSlug}_Usage_Limits_Report_${dateStamp}.pdf`;
  } else if (mod === 'payments') {
    const { data } = await supabase
      .from('payments')
      .select('provider, status, amount_paise, paid_at, created_at, orders(order_number)')
      .eq('store_id', owner.storeId)
      .order('created_at', { ascending: false })
      .limit(400);

    const rows = (data ?? []).map((p) => {
      const ord = Array.isArray(p.orders) ? p.orders[0] : p.orders;
      return [
        String((ord as { order_number?: string } | null)?.order_number ?? '-'),
        String(p.provider ?? ''),
        String(p.status ?? ''),
        `Rs. ${formatPlainInr(Number(p.amount_paise ?? 0))}`,
        formatIST(String(p.paid_at ?? p.created_at)),
      ];
    });

    pdfBytes = await renderTabularPdf({
      storeName: branding.storeName,
      store: storeHeader,
      title: 'Payments Report',
      subtitle: `${rows.length} transactions`,
      generatedAt,
      orientation,
      columns: [
        { header: 'Order #', widthRatio: 1.6 },
        { header: 'Method / Provider', widthRatio: 1.5 },
        { header: 'Status', widthRatio: 1.2 },
        { header: 'Amount (Rs.)', widthRatio: 1.4, align: 'right' },
        { header: 'Date', widthRatio: 1.8 },
      ],
      rows,
    });
    filename = `${storeSlug}_Payments_Report_${dateStamp}.pdf`;
  } else if (mod === 'reports') {
    const { data } = await supabase
      .from('orders')
      .select('order_number, customer_name, subtotal_paise, discount_paise, tax_paise, total_paise, payment_status, created_at')
      .eq('store_id', owner.storeId)
      .order('created_at', { ascending: false })
      .limit(400);

    const list = data ?? [];
    let totalSales = 0;
    let totalDiscounts = 0;
    let totalTax = 0;
    for (const o of list) {
      totalSales += Number(o.total_paise ?? 0);
      totalDiscounts += Number(o.discount_paise ?? 0);
      totalTax += Number(o.tax_paise ?? 0);
    }

    const rows = list.map((o) => [
      String(o.order_number ?? ''),
      String(o.customer_name ?? 'Walk-in'),
      `Rs. ${formatPlainInr(Number(o.discount_paise ?? 0))}`,
      `Rs. ${formatPlainInr(Number(o.tax_paise ?? 0))}`,
      `Rs. ${formatPlainInr(Number(o.total_paise ?? 0))}`,
      String(o.payment_status ?? ''),
      formatIST(String(o.created_at)),
    ]);

    pdfBytes = await renderTabularPdf({
      storeName: branding.storeName,
      store: storeHeader,
      title: 'Sales Report',
      subtitle: `${rows.length} orders`,
      generatedAt,
      orientation,
      summary: [
        { label: 'Total Orders', value: String(list.length) },
        { label: 'Total Sales', value: `Rs. ${formatPlainInr(totalSales)}` },
        { label: 'Discounts', value: `Rs. ${formatPlainInr(totalDiscounts)}` },
        { label: 'GST Collected', value: `Rs. ${formatPlainInr(totalTax)}` },
      ],
      columns: [
        { header: 'Order #', widthRatio: 1.4 },
        { header: 'Customer', widthRatio: 1.8 },
        { header: 'Discount', widthRatio: 1.1, align: 'right' },
        { header: 'GST', widthRatio: 1.1, align: 'right' },
        { header: 'Total (Rs.)', widthRatio: 1.3, align: 'right' },
        { header: 'Payment', widthRatio: 1.1 },
        { header: 'Date', widthRatio: 1.5 },
      ],
      rows,
    });
    filename = `${storeSlug}_Sales_Report_${dateStamp}.pdf`;
  } else if (mod === 'variants') {
    const { data } = await supabase
      .from('product_variants')
      .select(
        'sku, label, size_label, colour, finish, sale_price_paise, price_unit, is_active, products!inner(name, sku, category_id, brand_id, unit_of_sale, categories(name), brands(name), product_images(public_url, is_primary, sort_order)), inventory(on_hand, reserved)',
      )
      .eq('store_id', owner.storeId)
      .order('sku', { ascending: true })
      .limit(includeImages ? 150 : 600);

    const list = (data ?? []).filter((v) => {
      const prod = Array.isArray(v.products) ? v.products[0] : v.products;
      if (!prod) return false;
      if (categoryId && (prod as { category_id?: string }).category_id !== categoryId) return false;
      if (brandId && (prod as { brand_id?: string }).brand_id !== brandId) return false;
      return true;
    });

    if (includeImages) {
      const items: ProductCataloguePdfCard[] = await Promise.all(
        list.map(async (v) => {
          const prod = (Array.isArray(v.products) ? v.products[0] : v.products) as {
            name?: string;
            sku?: string;
            unit_of_sale?: string;
            categories?: { name?: string } | { name?: string }[] | null;
            brands?: { name?: string } | { name?: string }[] | null;
            product_images?: { public_url?: string; is_primary?: boolean; sort_order?: number }[];
          };
          const cat = Array.isArray(prod.categories) ? prod.categories[0] : prod.categories;
          const br = Array.isArray(prod.brands) ? prod.brands[0] : prod.brands;
          const imgs = [...(prod.product_images ?? [])].sort((a, b) =>
            a.is_primary === b.is_primary ? (a.sort_order ?? 0) - (b.sort_order ?? 0) : a.is_primary ? -1 : 1,
          );
          const embeddedImg = await fetchProductImageForPdf(imgs[0]?.public_url ?? null);
          const invRaw = Array.isArray(v.inventory) ? v.inventory[0] : v.inventory;
          const avail = invRaw ? Math.max(0, Number(invRaw.on_hand ?? 0) - Number(invRaw.reserved ?? 0)) : 0;
          const attrs = [v.size_label, v.colour, v.finish].filter(Boolean).join(' · ');
          return {
            name: `${String(prod.name ?? '')} — ${String(v.label ?? 'Default')}`,
            sku: String(v.sku ?? ''),
            category: cat?.name,
            brand: br?.name,
            sellingPrice: `Rs. ${formatPlainInr(Number(v.sale_price_paise ?? 0))}`,
            stockText: `${avail} ${String(v.price_unit ?? prod.unit_of_sale ?? 'unit')}`,
            unit: String(v.price_unit ?? prod.unit_of_sale ?? ''),
            variantsText: attrs || String(v.label ?? ''),
            image: embeddedImg,
          };
        }),
      );
      pdfBytes = await renderProductCataloguePdf({
        store: storeHeader,
        title: 'Product Variants Report',
        subtitle: `${items.length} variants`,
        generatedAt,
        orientation,
        items,
      });
      filename = `${storeSlug}_Variants_With_Images_${dateStamp}.pdf`;
    } else {
      const rows = list.map((v) => {
        const prod = (Array.isArray(v.products) ? v.products[0] : v.products) as {
          name?: string;
          unit_of_sale?: string;
          categories?: { name?: string } | { name?: string }[] | null;
        };
        const cat = Array.isArray(prod.categories) ? prod.categories[0] : prod.categories;
        const invRaw = Array.isArray(v.inventory) ? v.inventory[0] : v.inventory;
        const avail = invRaw ? Math.max(0, Number(invRaw.on_hand ?? 0) - Number(invRaw.reserved ?? 0)) : 0;
        const attrs = [v.size_label, v.colour, v.finish].filter(Boolean).join(', ') || '-';
        return [
          String(v.sku ?? ''),
          String(prod.name ?? ''),
          String(v.label ?? 'Default'),
          String(cat?.name ?? '-'),
          attrs,
          `Rs. ${formatPlainInr(Number(v.sale_price_paise ?? 0))}`,
          String(avail),
          v.is_active ? 'Active' : 'Inactive',
        ];
      });
      pdfBytes = await renderTabularPdf({
        storeName: branding.storeName,
        store: storeHeader,
        title: 'Product Variants Report',
        subtitle: `${rows.length} variants`,
        generatedAt,
        orientation,
        columns: [
          { header: 'Variant SKU', widthRatio: 1.2 },
          { header: 'Product', widthRatio: 2.0 },
          { header: 'Variant', widthRatio: 1.2 },
          { header: 'Category', widthRatio: 1.2 },
          { header: 'Attributes', widthRatio: 1.4 },
          { header: 'Price (Rs.)', widthRatio: 1.1, align: 'right' },
          { header: 'Stock', widthRatio: 0.7, align: 'right' },
          { header: 'Status', widthRatio: 0.8 },
        ],
        rows,
      });
      filename = `${storeSlug}_Variants_${dateStamp}.pdf`;
    }
  } else if (mod === 'prices') {
    const { data: storeTax } = await supabase.from('stores').select('prices_include_gst').eq('id', owner.storeId).maybeSingle();
    const gstNote = storeTax?.prices_include_gst ? 'Prices inclusive of GST' : 'Prices exclusive of GST';

    let query = supabase
      .from('products')
      .select(
        'sku, name, gst_rate_bps, unit_of_sale, categories(name), brands(name), product_variants(label, size_label, sale_price_paise, mrp_paise, price_unit, is_default), product_images(public_url, is_primary, sort_order)',
      )
      .eq('store_id', owner.storeId)
      .eq('status', 'active')
      .order('name', { ascending: true })
      .limit(includeImages ? 120 : 500);

    if (categoryId) query = query.eq('category_id', categoryId);
    if (brandId) query = query.eq('brand_id', brandId);
    const { data } = await query;
    const list = data ?? [];

    if (includeImages) {
      const items: ProductCataloguePdfCard[] = await Promise.all(
        list.map(async (p) => {
          const cat = Array.isArray(p.categories) ? p.categories[0] : p.categories;
          const br = Array.isArray(p.brands) ? p.brands[0] : p.brands;
          const variants = Array.isArray(p.product_variants) ? p.product_variants : [];
          const defVar = variants.find((v: { is_default?: boolean }) => v.is_default) ?? variants[0];
          const sale = Number((defVar as { sale_price_paise?: number } | undefined)?.sale_price_paise ?? 0);
          const mrp = Number((defVar as { mrp_paise?: number } | undefined)?.mrp_paise ?? 0);
          const imgs = [...(Array.isArray(p.product_images) ? p.product_images : [])].sort((a: { is_primary?: boolean; sort_order?: number }, b: { is_primary?: boolean; sort_order?: number }) =>
            a.is_primary === b.is_primary ? (a.sort_order ?? 0) - (b.sort_order ?? 0) : a.is_primary ? -1 : 1,
          );
          const embeddedImg = await fetchProductImageForPdf((imgs[0] as { public_url?: string } | undefined)?.public_url ?? null);
          return {
            name: String(p.name ?? ''),
            sku: String(p.sku ?? ''),
            category: (cat as { name?: string } | null)?.name,
            brand: (br as { name?: string } | null)?.name,
            sellingPrice: `Rs. ${formatPlainInr(sale)}${mrp > sale ? ` (MRP Rs. ${formatPlainInr(mrp)})` : ''}`,
            unit: String((defVar as { price_unit?: string } | undefined)?.price_unit ?? p.unit_of_sale ?? ''),
            variantsText: `${(defVar as { size_label?: string } | undefined)?.size_label ?? ''} · GST ${(Number(p.gst_rate_bps ?? 0) / 100).toFixed(0)}%`.replace(/^ · /, ''),
            image: embeddedImg,
          };
        }),
      );
      pdfBytes = await renderProductCataloguePdf({
        store: storeHeader,
        title: 'Product Price List',
        subtitle: `${items.length} products · ${gstNote}`,
        generatedAt,
        orientation,
        items,
      });
      filename = `${storeSlug}_Price_List_With_Images_${dateStamp}.pdf`;
    } else {
      const rows = list.map((p) => {
        const cat = Array.isArray(p.categories) ? p.categories[0] : p.categories;
        const br = Array.isArray(p.brands) ? p.brands[0] : p.brands;
        const variants = Array.isArray(p.product_variants) ? p.product_variants : [];
        const defVar = variants.find((v: { is_default?: boolean }) => v.is_default) ?? variants[0];
        const sale = Number((defVar as { sale_price_paise?: number } | undefined)?.sale_price_paise ?? 0);
        const mrp = Number((defVar as { mrp_paise?: number } | undefined)?.mrp_paise ?? 0);
        return [
          String(p.sku ?? ''),
          String(p.name ?? ''),
          String((cat as { name?: string } | null)?.name ?? '-'),
          String((br as { name?: string } | null)?.name ?? '-'),
          String((defVar as { size_label?: string } | undefined)?.size_label ?? '-'),
          mrp > 0 ? `Rs. ${formatPlainInr(mrp)}` : '-',
          `Rs. ${formatPlainInr(sale)}`,
          String(p.unit_of_sale ?? ''),
          `${(Number(p.gst_rate_bps ?? 0) / 100).toFixed(0)}%`,
        ];
      });
      pdfBytes = await renderTabularPdf({
        storeName: branding.storeName,
        store: storeHeader,
        title: 'Product Price List',
        subtitle: `${rows.length} products · ${gstNote}`,
        generatedAt,
        orientation,
        columns: [
          { header: 'SKU', widthRatio: 1.0 },
          { header: 'Product Name', widthRatio: 2.2 },
          { header: 'Category', widthRatio: 1.2 },
          { header: 'Brand', widthRatio: 1.1 },
          { header: 'Size', widthRatio: 1.1 },
          { header: 'MRP (Rs.)', widthRatio: 1.0, align: 'right' },
          { header: 'Selling Price', widthRatio: 1.1, align: 'right' },
          { header: 'Unit', widthRatio: 0.7 },
          { header: 'GST', widthRatio: 0.6, align: 'right' },
        ],
        rows,
      });
      filename = `${storeSlug}_Price_List_${dateStamp}.pdf`;
    }
  } else if (mod === 'low-stock') {
    const { data } = await supabase
      .from('inventory')
      .select(
        'on_hand, reserved, reorder_level, product_variants!inner(sku, label, sale_price_paise, products!inner(name, category_id, brand_id, unit_of_sale, categories(name), brands(name), product_images(public_url, is_primary, sort_order)))',
      )
      .eq('store_id', owner.storeId)
      .limit(includeImages ? 150 : 600);

    const lowList = (data ?? []).filter((inv) => {
      const pv = Array.isArray(inv.product_variants) ? inv.product_variants[0] : inv.product_variants;
      const prod = pv && typeof pv === 'object' && 'products' in pv ? (Array.isArray(pv.products) ? pv.products[0] : pv.products) : null;
      if (!prod) return false;
      if (categoryId && (prod as { category_id?: string }).category_id !== categoryId) return false;
      if (brandId && (prod as { brand_id?: string }).brand_id !== brandId) return false;
      const avail = Math.max(0, Number(inv.on_hand ?? 0) - Number(inv.reserved ?? 0));
      const reorder = Number(inv.reorder_level ?? 0);
      return avail === 0 || avail <= reorder;
    });

    const outCount = lowList.filter((inv) => Math.max(0, Number(inv.on_hand ?? 0) - Number(inv.reserved ?? 0)) === 0).length;
    const lowOnlyCount = lowList.length - outCount;

    if (includeImages) {
      const items: ProductCataloguePdfCard[] = await Promise.all(
        lowList.map(async (inv) => {
          const pv = Array.isArray(inv.product_variants) ? inv.product_variants[0] : inv.product_variants;
          const prod = pv && typeof pv === 'object' && 'products' in pv ? (Array.isArray(pv.products) ? pv.products[0] : pv.products) : null;
          const pObj = prod as {
            name?: string;
            unit_of_sale?: string;
            categories?: { name?: string } | { name?: string }[] | null;
            brands?: { name?: string } | { name?: string }[] | null;
            product_images?: { public_url?: string; is_primary?: boolean; sort_order?: number }[];
          } | null;
          const cat = pObj?.categories ? (Array.isArray(pObj.categories) ? pObj.categories[0] : pObj.categories) : null;
          const br = pObj?.brands ? (Array.isArray(pObj.brands) ? pObj.brands[0] : pObj.brands) : null;
          const imgs = [...(pObj?.product_images ?? [])].sort((a, b) =>
            a.is_primary === b.is_primary ? (a.sort_order ?? 0) - (b.sort_order ?? 0) : a.is_primary ? -1 : 1,
          );
          const embeddedImg = await fetchProductImageForPdf(imgs[0]?.public_url ?? null);
          const avail = Math.max(0, Number(inv.on_hand ?? 0) - Number(inv.reserved ?? 0));
          const reorder = Number(inv.reorder_level ?? 0);
          const shortage = Math.max(0, reorder - avail);
          const statusLabel = avail === 0 ? '[OUT OF STOCK]' : '[LOW STOCK]';
          return {
            name: `${statusLabel} ${String(pObj?.name ?? '-')}`,
            sku: String((pv as { sku?: string } | null)?.sku ?? '-'),
            category: cat?.name,
            brand: br?.name,
            stockText: `Avail: ${avail} | Reorder: ${reorder} | Shortage: ${shortage}`,
            unit: String(pObj?.unit_of_sale ?? 'unit'),
            variantsText: String((pv as { label?: string } | null)?.label ?? 'Default'),
            image: embeddedImg,
          };
        }),
      );
      pdfBytes = await renderProductCataloguePdf({
        store: storeHeader,
        title: 'Low-Stock & Reorder Report',
        subtitle: `${lowList.length} items (${outCount} out of stock, ${lowOnlyCount} low stock)`,
        generatedAt,
        orientation,
        items,
      });
      filename = `${storeSlug}_Low_Stock_With_Images_${dateStamp}.pdf`;
    } else {
      const rows = lowList.map((inv) => {
        const pv = Array.isArray(inv.product_variants) ? inv.product_variants[0] : inv.product_variants;
        const prod = pv && typeof pv === 'object' && 'products' in pv ? (Array.isArray(pv.products) ? pv.products[0] : pv.products) : null;
        const avail = Math.max(0, Number(inv.on_hand ?? 0) - Number(inv.reserved ?? 0));
        const reorder = Number(inv.reorder_level ?? 0);
        const shortage = Math.max(0, reorder - avail);
        const recommended = shortage > 0 ? shortage + reorder : reorder;
        return [
          String((pv as { sku?: string } | null)?.sku ?? '-'),
          String((prod as { name?: string } | null)?.name ?? '-'),
          String((pv as { label?: string } | null)?.label ?? 'Default'),
          String(avail),
          String(reorder),
          String(shortage),
          String(recommended),
          avail === 0 ? 'OUT OF STOCK' : 'LOW STOCK',
        ];
      });
      pdfBytes = await renderTabularPdf({
        storeName: branding.storeName,
        store: storeHeader,
        title: 'Low-Stock & Reorder Report',
        subtitle: `${lowList.length} items requiring replenishment`,
        generatedAt,
        orientation,
        summary: [
          { label: 'Total Requiring Replenishment', value: String(lowList.length) },
          { label: 'Out of Stock', value: String(outCount) },
          { label: 'Low Stock', value: String(lowOnlyCount) },
        ],
        columns: [
          { header: 'SKU', widthRatio: 1.2 },
          { header: 'Product', widthRatio: 2.2 },
          { header: 'Variant', widthRatio: 1.2 },
          { header: 'Available', widthRatio: 0.8, align: 'right' },
          { header: 'Reorder At', widthRatio: 0.8, align: 'right' },
          { header: 'Shortage', widthRatio: 0.8, align: 'right' },
          { header: 'Rec. Order', widthRatio: 0.9, align: 'right' },
          { header: 'Status', widthRatio: 1.2 },
        ],
        rows,
      });
      filename = `${storeSlug}_Low_Stock_Report_${dateStamp}.pdf`;
    }
  } else {
    return NextResponse.json({ error: 'Unsupported PDF export module.' }, { status: 400 });
  }

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${disposition}; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
