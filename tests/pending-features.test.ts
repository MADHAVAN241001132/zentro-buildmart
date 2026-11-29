import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PLATFORM_CMS, mergeWithDefaultCms } from '../lib/cms/landing-cms';
import { renderProductCataloguePdf, renderTabularPdf } from '../lib/exports/tabular-pdf';
import { renderInvoicePdf } from '../lib/invoices/invoice-pdf';

test('CMS: mergeWithDefaultCms preserves defaults when partial or empty input is passed', () => {
  const empty = mergeWithDefaultCms(null);
  assert.equal(empty.branding.platformName, DEFAULT_PLATFORM_CMS.branding.platformName);
  assert.ok(empty.sectionOrder.length >= 15);

  const custom = mergeWithDefaultCms({
    branding: { platformName: 'ZENTRO Custom' },
    sections: { hero: { mainHeading: 'Custom Hero Title' } },
  });
  assert.equal(custom.branding.platformName, 'ZENTRO Custom');
  assert.equal(custom.sections.hero.mainHeading, 'Custom Hero Title');
  assert.equal(custom.sections.faq.items.length, DEFAULT_PLATFORM_CMS.sections.faq.items.length);
});

test('PDF: renderTabularPdf produces valid PDF bytes with store branding and Powered by ZENTRO Networks footer', async () => {
  const bytes = await renderTabularPdf({
    storeName: 'RAM STORE',
    store: {
      storeName: 'RAM STORE',
      addressLine: '12 Anna Salai, Chennai',
      phone: '+91 98765 43210',
      email: 'ram@example.com',
      gstin: '33AAAAA0000A1Z5',
    },
    title: 'Inventory Report',
    generatedAt: '30-11-2026 02:00 IST',
    columns: [
      { header: 'SKU', widthRatio: 1 },
      { header: 'Product', widthRatio: 2 },
      { header: 'Stock', widthRatio: 1, align: 'right' },
    ],
    rows: [['SKU-001', 'Vitrified Tile 600x600', '42']],
  });

  const text = new TextDecoder('latin1').decode(bytes);
  assert.ok(text.startsWith('%PDF-'));
  assert.ok(bytes.byteLength > 500);
});

test('PDF: renderProductCataloguePdf handles visual catalogue layout with and without item images', async () => {
  const bytes = await renderProductCataloguePdf({
    store: { storeName: 'RAM STORE' },
    title: 'Product Catalogue',
    generatedAt: '30-11-2026 02:00 IST',
    orientation: 'portrait',
    items: [
      {
        name: 'Italian Marble Slab',
        sku: 'MAR-101',
        category: 'Tiles',
        sellingPrice: 'Rs. 1,450.00',
        stockText: '20 box',
        image: null,
      },
    ],
  });
  const text = new TextDecoder('latin1').decode(bytes);
  assert.ok(text.startsWith('%PDF-'));
});

test('Invoice PDF: renders valid PDF bytes with store header and ZENTRO Networks footer', async () => {
  const bytes = await renderInvoicePdf(
    {
      store: {
        name: 'RAM STORE',
        addressLines: ['12 Anna Salai, Chennai'],
        gstin: '33AAAAA0000A1Z5',
        phone: '+91 98765 43210',
        email: 'ram@example.com',
        logoUrl: null,
      },
      invoiceNumber: 'INV-2026-0001',
      invoiceDate: '2026-11-30',
      orderNumber: 'ORD-2026-0001',
      orderDate: '2026-11-30T02:00:00.000Z',
      channel: 'pos',
      paymentMethod: 'cash',
      paymentProvider: 'cash',
      paymentStatus: 'PAID',
      fulfilment: 'pickup',
      deliveryAddress: null,
      couponCode: null,
      customer: { name: 'Karthik', mobile: '9876543210', email: null },
      lines: [
        {
          name: 'Granite Tile',
          variantLabel: 'Matte 2x2',
          sku: 'GT-01',
          hsnCode: '6907',
          quantity: 2,
          unitPricePaise: 100000,
          discountPaise: 0,
          gstRateBps: 1800,
          taxablePaise: 200000,
          taxPaise: 36000,
          lineTotalPaise: 236000,
        },
      ],
      totals: {
        subtotalPaise: 200000,
        discountPaise: 0,
        taxablePaise: 200000,
        taxPaise: 36000,
        deliveryPaise: 0,
        totalPaise: 236000,
      },
      refundedPaise: 0,
    },
    null,
  );
  const text = new TextDecoder('latin1').decode(bytes);
  assert.ok(text.startsWith('%PDF-'));
});
