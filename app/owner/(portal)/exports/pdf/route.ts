import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isFeatureEnabled } from '@/lib/services/entitlements';
import { requireOwner, routeDeniedResponse } from '@/lib/services/owner';
import { renderTabularPdf, type PdfTableColumn } from '@/lib/exports/tabular-pdf';
import { formatPlainInr } from '@/lib/invoices/invoice-math';
import { formatIST } from '@/lib/format-ist';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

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
  const mod = url.searchParams.get('module') ?? 'products';
  const supabase = await createSupabaseServerClient();
  const generatedAt = formatIST(new Date().toISOString());

  let title = 'Store Export';
  let subtitle = '';
  let columns: PdfTableColumn[] = [];
  let rows: string[][] = [];

  if (mod === 'products') {
    title = 'Product Catalogue';
    const q = url.searchParams.get('q')?.trim() || '';
    const category = url.searchParams.get('category')?.trim() || '';
    const brand = url.searchParams.get('brand')?.trim() || '';
    const status = url.searchParams.get('status')?.trim() || '';

    let query = supabase
      .from('products')
      .select('sku, name, status, visibility, gst_rate_bps, categories(name), brands(name), product_variants(sale_price_paise, is_default)')
      .eq('store_id', owner.storeId)
      .order('name', { ascending: true })
      .limit(500);

    if (q) query = query.textSearch('search_tsv', q, { config: 'simple', type: 'websearch' });
    if (category) query = query.eq('category_id', category);
    if (brand) query = query.eq('brand_id', brand);
    if (status) query = query.eq('status', status);

    const { data } = await query;
    columns = [
      { header: 'SKU', widthRatio: 1.2 },
      { header: 'Product Name', widthRatio: 2.8 },
      { header: 'Category', widthRatio: 1.5 },
      { header: 'Brand', widthRatio: 1.4 },
      { header: 'Price (Rs.)', widthRatio: 1.2, align: 'right' },
      { header: 'GST %', widthRatio: 0.8, align: 'right' },
      { header: 'Status', widthRatio: 1.0 },
    ];
    rows = (data ?? []).map((p) => {
      const cat = Array.isArray(p.categories) ? p.categories[0] : p.categories;
      const br = Array.isArray(p.brands) ? p.brands[0] : p.brands;
      const variants = Array.isArray(p.product_variants) ? p.product_variants : [];
      const defVar = variants.find((v: { is_default?: boolean }) => v.is_default) ?? variants[0];
      const pricePaise = Number((defVar as { sale_price_paise?: number } | undefined)?.sale_price_paise ?? 0);
      return [
        String(p.sku ?? ''),
        String(p.name ?? ''),
        String((cat as { name?: string } | null)?.name ?? '-'),
        String((br as { name?: string } | null)?.name ?? '-'),
        `Rs. ${formatPlainInr(pricePaise)}`,
        `${(Number(p.gst_rate_bps ?? 0) / 100).toFixed(0)}%`,
        String(p.status ?? ''),
      ];
    });
    subtitle = `${rows.length} products`;
  } else if (mod === 'orders') {
    title = 'Orders Register';
    const { data } = await supabase
      .from('orders')
      .select('order_number, order_status, payment_status, payment_method, total_paise, created_at, customer_name')
      .eq('store_id', owner.storeId)
      .order('created_at', { ascending: false })
      .limit(400);

    columns = [
      { header: 'Order #', widthRatio: 1.4 },
      { header: 'Customer', widthRatio: 2.0 },
      { header: 'Method', widthRatio: 1.0 },
      { header: 'Order Status', widthRatio: 1.3 },
      { header: 'Payment', widthRatio: 1.2 },
      { header: 'Total (Rs.)', widthRatio: 1.3, align: 'right' },
      { header: 'Date', widthRatio: 1.5 },
    ];
    rows = (data ?? []).map((o) => [
      String(o.order_number ?? ''),
      String(o.customer_name ?? 'Walk-in'),
      String(o.payment_method ?? ''),
      String(o.order_status ?? ''),
      String(o.payment_status ?? ''),
      `Rs. ${formatPlainInr(Number(o.total_paise ?? 0))}`,
      formatIST(String(o.created_at)),
    ]);
    subtitle = `${rows.length} orders`;
  } else if (mod === 'customers') {
    title = 'Customers Directory';
    const { data } = await supabase
      .from('customers')
      .select('full_name, mobile, is_credit_approved, credit_limit_paise, created_at')
      .eq('store_id', owner.storeId)
      .order('full_name', { ascending: true })
      .limit(500);

    columns = [
      { header: 'Customer Name', widthRatio: 2.5 },
      { header: 'Mobile', widthRatio: 1.4 },
      { header: 'Credit Approved', widthRatio: 1.2 },
      { header: 'Credit Limit', widthRatio: 1.4, align: 'right' },
      { header: 'Added On', widthRatio: 1.6 },
    ];
    rows = (data ?? []).map((c) => [
      String(c.full_name ?? ''),
      String(c.mobile ?? '-'),
      c.is_credit_approved ? 'Approved' : 'No',
      `Rs. ${formatPlainInr(Number(c.credit_limit_paise ?? 0))}`,
      formatIST(String(c.created_at)),
    ]);
    subtitle = `${rows.length} customers`;
  } else if (mod === 'suppliers') {
    title = 'Suppliers Directory';
    const { data } = await supabase
      .from('suppliers')
      .select('name, phone, gstin, payment_terms_days, is_active')
      .eq('store_id', owner.storeId)
      .order('name', { ascending: true })
      .limit(400);

    columns = [
      { header: 'Supplier', widthRatio: 2.5 },
      { header: 'Phone', widthRatio: 1.4 },
      { header: 'GSTIN', widthRatio: 1.8 },
      { header: 'Terms (Days)', widthRatio: 1.1, align: 'right' },
      { header: 'Status', widthRatio: 1.0 },
    ];
    rows = (data ?? []).map((s) => [
      String(s.name ?? ''),
      String(s.phone ?? '-'),
      String(s.gstin ?? '-'),
      String(s.payment_terms_days ?? 0),
      s.is_active ? 'Active' : 'Inactive',
    ]);
    subtitle = `${rows.length} suppliers`;
  } else if (mod === 'inventory') {
    title = 'Inventory Stock Report';
    const { data } = await supabase
      .from('inventory')
      .select('on_hand, reserved, reorder_level, product_variants(sku, label, products(name))')
      .eq('store_id', owner.storeId)
      .limit(500);

    columns = [
      { header: 'SKU', widthRatio: 1.3 },
      { header: 'Product', widthRatio: 2.5 },
      { header: 'Variant', widthRatio: 1.6 },
      { header: 'On Hand', widthRatio: 1.0, align: 'right' },
      { header: 'Reserved', widthRatio: 1.0, align: 'right' },
      { header: 'Available', widthRatio: 1.0, align: 'right' },
      { header: 'Reorder At', widthRatio: 1.0, align: 'right' },
    ];
    rows = (data ?? []).map((inv) => {
      const pv = Array.isArray(inv.product_variants) ? inv.product_variants[0] : inv.product_variants;
      const prod = pv && typeof pv === 'object' && 'products' in pv
        ? (Array.isArray(pv.products) ? pv.products[0] : pv.products)
        : null;
      const onHand = Number(inv.on_hand ?? 0);
      const reserved = Number(inv.reserved ?? 0);
      return [
        String((pv as { sku?: string } | null)?.sku ?? '-'),
        String((prod as { name?: string } | null)?.name ?? '-'),
        String((pv as { label?: string } | null)?.label ?? 'Default'),
        String(onHand),
        String(reserved),
        String(Math.max(0, onHand - reserved)),
        String(Number(inv.reorder_level ?? 0)),
      ];
    });
    subtitle = `${rows.length} stock items`;
  } else {
    return NextResponse.json({ error: 'Unsupported PDF export module.' }, { status: 400 });
  }

  const pdfBytes = await renderTabularPdf({
    storeName: owner.storeName,
    title,
    subtitle,
    generatedAt,
    columns,
    rows,
  });

  const safeFile = `${mod}-export-${new Date().toISOString().slice(0, 10)}.pdf`;
  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${safeFile}"`,
      'Cache-Control': 'no-store',
    },
  });
}
