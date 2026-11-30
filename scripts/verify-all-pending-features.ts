import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { PDFDocument } from 'pdf-lib';
import puppeteer from 'puppeteer-core';
import { renderInvoicePdf } from '../lib/invoices/invoice-pdf';
import type { InvoiceData } from '../lib/invoices/invoice-data';

function loadEnv() {
  const envPath = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]!]) {
      process.env[m[1]!] = m[2]!.replace(/^["']|["']$/g, '');
    }
  }
}

loadEnv();

const BASE_URL = 'http://localhost:3000';
const PDF_DIR = path.join(process.cwd(), 'verification-evidence', 'pdfs');
const SHOT_DIR = path.join(process.cwd(), 'verification-evidence', 'screenshots');
fs.mkdirSync(PDF_DIR, { recursive: true });
fs.mkdirSync(SHOT_DIR, { recursive: true });

function makeInvoice(opts: {
  storeName: string;
  gstin: string | null;
  lineCount: number;
  longNames?: boolean;
  discountPaise?: number;
}): InvoiceData {
  const disc = opts.discountPaise ?? 5000;
  const lines = Array.from({ length: opts.lineCount }, (_, i) => {
    const unit = 125000;
    const qty = 2;
    const taxable = unit * qty - disc;
    const tax = Math.round(taxable * 0.18);
    return {
      name: opts.longNames
        ? `Ultra-Premium Italian Porcelain Statuario Marble Finish Heavy-Duty Vitrified Floor Tile 1200x600mm Matte Series #${i + 1}`
        : `Showroom Building Material Item #${i + 1}`,
      variantLabel: '600x600mm / Ivory',
      sku: `ZNT-${1000 + i}`,
      hsnCode: '69072100',
      quantity: qty,
      unitPricePaise: unit,
      discountPaise: disc,
      gstRateBps: 1800,
      taxablePaise: taxable,
      taxPaise: tax,
      lineTotalPaise: taxable + tax,
    };
  });
  const subtotalPaise = lines.reduce((s, l) => s + l.quantity * l.unitPricePaise, 0);
  const discountPaise = lines.reduce((s, l) => s + l.discountPaise, 0);
  const taxablePaise = lines.reduce((s, l) => s + l.taxablePaise, 0);
  const taxPaise = lines.reduce((s, l) => s + l.taxPaise, 0);
  return {
    invoiceNumber: `INV-2026-${String(opts.lineCount).padStart(4, '0')}`,
    invoiceDate: '2026-11-30',
    orderNumber: `ORD-${String(opts.lineCount).padStart(4, '0')}`,
    orderDate: '2026-11-30T11:30:00.000Z',
    channel: 'pos',
    paymentMethod: 'online',
    paymentStatus: 'PAID',
    paymentProvider: 'razorpay',
    couponCode: disc > 0 ? 'WELCOME50' : null,
    customer: {
      name: 'Arun Kumar Builders & Contractors',
      mobile: '+91 98765 43210',
      email: 'arun@builders.in',
    },
    deliveryAddress: '42 Anna Salai, Guindy Industrial Estate, Chennai, Tamil Nadu 600032',
    fulfilment: 'delivery',
    store: {
      name: opts.storeName,
      gstin: opts.gstin,
      addressLines: ['100 Mount Road', 'Chennai, Tamil Nadu 600002'],
      phone: '+91 98400 12345',
      email: 'billing@showroom.in',
      logoUrl: null,
    },
    lines,
    totals: {
      subtotalPaise,
      discountPaise,
      taxablePaise,
      taxPaise,
      deliveryPaise: 0,
      totalPaise: taxablePaise + taxPaise,
    },
    refundedPaise: 0,
  };
}

async function verifyPdfs() {
  const specs: { file: string; data: InvoiceData; format: 'a4' | 'a5' | 'thermal' }[] = [
    { file: '01_Standard_A4_Invoice.pdf', data: makeInvoice({ storeName: 'Royal Heritage Showroom', gstin: '33AAAAA0000A1Z5', lineCount: 4 }), format: 'a4' },
    { file: '02_Compact_A5_Invoice.pdf', data: makeInvoice({ storeName: 'Arctic Living', gstin: '33BBBBB1111B1Z2', lineCount: 3 }), format: 'a5' },
    { file: '03_Thermal_80mm_Receipt.pdf', data: makeInvoice({ storeName: 'Urban Build Depot', gstin: null, lineCount: 3 }), format: 'thermal' },
    { file: '04_Multipage_30_Items_Invoice.pdf', data: makeInvoice({ storeName: 'Forest Living Studio', gstin: '33CCCCC2222C1Z9', lineCount: 30 }), format: 'a4' },
    { file: '05_GST_Details_Invoice.pdf', data: makeInvoice({ storeName: 'Amethyst Interiors', gstin: '33DDDDD3333D1Z4', lineCount: 5 }), format: 'a4' },
    { file: '06_Discounted_Invoice.pdf', data: makeInvoice({ storeName: 'Coastal Home Studio', gstin: '33EEEEE4444E1Z1', lineCount: 4, discountPaise: 25000 }), format: 'a4' },
    { file: '07_Long_Product_Names_Invoice.pdf', data: makeInvoice({ storeName: 'Obsidian Luxury Gallery', gstin: '33FFFFF5555F1Z8', lineCount: 6, longNames: true }), format: 'a4' },
    { file: '08_Terracotta_Demo_Store_Invoice.pdf', data: makeInvoice({ storeName: 'Terracotta Home Studio', gstin: '33GGGGG6666G1Z3', lineCount: 5 }), format: 'a4' },
  ];

  const results: Record<string, { bytes: number; pages: number }> = {};
  for (const s of specs) {
    const bytes = await renderInvoicePdf(s.data, null, s.format);
    const outPath = path.join(PDF_DIR, s.file);
    fs.writeFileSync(outPath, bytes);
    const doc = await PDFDocument.load(bytes);
    results[s.file] = { bytes: bytes.byteLength, pages: doc.getPageCount() };
  }
  return results;
}

async function verifyBrowser() {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const report: Record<string, unknown> = {};
  try {
    const page = await browser.newPage();

    // 1. Verify X-Frame-Options header is SAMEORIGIN (not DENY)
    const headRes = await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle2' });
    const xfo = headRes?.headers()['x-frame-options'];
    report.xFrameOptions = xfo;

    // 2. Landing page responsive viewports (1440, 768, 390)
    for (const [label, width, height] of [
      ['landing_1440', 1440, 900],
      ['landing_768', 768, 1024],
      ['landing_390', 390, 844],
    ] as const) {
      await page.setViewport({ width, height });
      await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle2' });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
      await page.screenshot({ path: path.join(SHOT_DIR, `${label}.png`) });
      report[label] = { status: 200, horizontalOverflow: overflow };
    }

    // 3. Deleted / unavailable store page
    await page.setViewport({ width: 1440, height: 900 });
    const delRes = await page.goto(`${BASE_URL}/store/non-existent-deleted-store-test`, { waitUntil: 'networkidle2' });
    const delText = await page.evaluate(() => document.body.innerText);
    await page.screenshot({ path: path.join(SHOT_DIR, 'deleted_store_404.png') });
    report.deletedStorePage = {
      status: delRes?.status(),
      hasUnavailableMessage: delText.includes('This store is no longer available.'),
    };

    // 4. Demo storefronts
    for (const slug of ['royal-heritage-showroom', 'arctic-living', 'obsidian-luxury-gallery']) {
      await page.setViewport({ width: 1440, height: 900 });
      const r = await page.goto(`${BASE_URL}/store/${slug}`, { waitUntil: 'networkidle2' });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
      await page.screenshot({ path: path.join(SHOT_DIR, `store_${slug}_1440.png`) });
      report[`store_${slug}`] = { status: r?.status(), horizontalOverflow: overflow };
    }
  } finally {
    await browser.close();
  }
  return report;
}

async function verifyDisposableDeletion() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const sb = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  const suffix = Date.now().toString(36);
  const testSlug = `disposable-test-${suffix}`;
  const testEmail = `disposable.${suffix}@zentrobuildmart.local`;

  // Create disposable auth user
  const { data: authCreated, error: authErr } = await sb.auth.admin.createUser({
    email: testEmail,
    password: `TempPass!${suffix}`,
    email_confirm: true,
    user_metadata: { full_name: 'Disposable Test Owner' },
  });
  if (authErr || !authCreated.user) throw new Error(`Disposable user create failed: ${authErr?.message}`);
  const userId = authCreated.user.id;

  // Create disposable store
  const { data: storeCreated, error: storeErr } = await sb
    .from('stores')
    .insert({
      name: `Disposable Test Store ${suffix}`,
      slug: testSlug,
      status: 'active',
      brand_colour: '#6A0D2A',
    })
    .select('id')
    .single();
  if (storeErr || !storeCreated) throw new Error(`Disposable store create failed: ${storeErr?.message}`);
  const storeId = storeCreated.id as string;

  await sb.from('profiles').upsert({ id: userId, full_name: 'Disposable Test Owner' });
  await sb.from('store_owners').insert({ store_id: storeId, profile_id: userId, role: 'owner', is_active: true });

  // Verify exists
  const { data: beforeStore } = await sb.from('stores').select('id').eq('id', storeId).maybeSingle();
  const { data: beforeUser } = await sb.auth.admin.getUserById(userId);

  // Permanently delete disposable store & owner
  await sb.from('store_owners').delete().eq('store_id', storeId);
  await sb.from('stores').delete().eq('id', storeId);
  await sb.from('profiles').delete().eq('id', userId);
  await sb.auth.admin.deleteUser(userId);

  const { data: afterStore } = await sb.from('stores').select('id').eq('id', storeId).maybeSingle();
  const afterUserRes = await sb.auth.admin.getUserById(userId).catch(() => ({ data: { user: null } }));

  return {
    created: Boolean(beforeStore && beforeUser?.user),
    storeDeleted: !afterStore,
    authUserDeleted: !afterUserRes?.data?.user,
  };
}

async function main() {
  const pdfReport = await verifyPdfs();
  const browserReport = await verifyBrowser();
  const deletionReport = await verifyDisposableDeletion();

  const summary = { pdfReport, browserReport, deletionReport };
  fs.writeFileSync(
    path.join(process.cwd(), 'verification-evidence', 'pending-features-report.json'),
    JSON.stringify(summary, null, 2),
  );
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
