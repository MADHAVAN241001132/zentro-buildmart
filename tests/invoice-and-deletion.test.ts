import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument } from 'pdf-lib';
import { amountInWordsINR, isTaxInvoiceDocument } from '../lib/invoices/invoice-math';
import { renderInvoicePdf } from '../lib/invoices/invoice-pdf';
import type { InvoiceData } from '../lib/invoices/invoice-data';

function makeSampleInvoice(lineCount = 2): InvoiceData {
  const lines = Array.from({ length: lineCount }, (_, idx) => ({
    name:
      idx === 0
        ? 'Italian Porcelain Marble Finish Heavy Duty Vitrified Floor Tile 600x600mm Glossy Series'
        : `Sanitaryware Ceramic Item #${idx + 1}`,
    variantLabel: '600x600mm / Ivory',
    sku: `SKU-${100 + idx}`,
    hsnCode: '69072100',
    quantity: 2,
    unitPricePaise: 125000,
    discountPaise: 10000,
    gstRateBps: 1800,
    taxablePaise: 240000,
    taxPaise: 43200,
    lineTotalPaise: 283200,
  }));

  return {
    invoiceNumber: 'INV-2026-000125',
    invoiceDate: '2026-11-30',
    orderNumber: 'ORD-000125',
    orderDate: '2026-11-30T10:15:00.000Z',
    channel: 'pos',
    paymentMethod: 'online',
    paymentStatus: 'PAID',
    paymentProvider: 'razorpay',
    couponCode: null,
    customer: {
      name: 'Arun Kumar Constructions',
      mobile: '+91 98765 43210',
      email: 'arun@example.com',
    },
    deliveryAddress: '42 Anna Salai, Guindy, Chennai, Tamil Nadu 600032',
    fulfilment: 'delivery',
    store: {
      name: 'Royal Heritage Showroom',
      gstin: '33AAAAA0000A1Z5',
      addressLines: ['100 Mount Road', 'Chennai, Tamil Nadu 600002'],
      phone: '+91 98400 12345',
      email: 'sales@royalheritage.in',
      logoUrl: null,
    },
    lines,
    totals: {
      subtotalPaise: lineCount * 250000,
      discountPaise: lineCount * 10000,
      taxablePaise: lineCount * 240000,
      taxPaise: lineCount * 43200,
      deliveryPaise: 0,
      totalPaise: lineCount * 283200,
    },
    refundedPaise: 0,
  };
}

test('amountInWordsINR formats Indian numbering and paise accurately', () => {
  assert.equal(amountInWordsINR(0), 'Rupees Zero Only');
  assert.equal(amountInWordsINR(1250000), 'Rupees Twelve Thousand Five Hundred Only');
  assert.equal(amountInWordsINR(12550), 'Rupees One Hundred Twenty Five and Fifty Paise Only');
  assert.equal(amountInWordsINR(12545000), 'Rupees One Lakh Twenty Five Thousand Four Hundred Fifty Only');
});

test('isTaxInvoiceDocument differentiates tax invoices from non-GST bills', () => {
  assert.equal(isTaxInvoiceDocument('33AAAAA0000A1Z5', 0), true);
  assert.equal(isTaxInvoiceDocument(null, 1800), true);
  assert.equal(isTaxInvoiceDocument(null, 0), false);
});

test('renderInvoicePdf generates valid A4, A5, and 80mm Thermal PDFs including multipage', async () => {
  const small = makeSampleInvoice(3);
  const a4Bytes = await renderInvoicePdf(small, null, 'a4');
  const a5Bytes = await renderInvoicePdf(small, null, 'a5');
  const thermalBytes = await renderInvoicePdf(small, null, 'thermal');

  assert.ok(a4Bytes.byteLength > 2000);
  assert.ok(a5Bytes.byteLength > 2000);
  assert.ok(thermalBytes.byteLength > 2000);

  const a4Doc = await PDFDocument.load(a4Bytes);
  const a5Doc = await PDFDocument.load(a5Bytes);
  const thermalDoc = await PDFDocument.load(thermalBytes);
  assert.equal(a4Doc.getPageCount(), 1);
  assert.equal(a5Doc.getPageCount(), 1);
  assert.equal(thermalDoc.getPageCount(), 1);
  assert.ok(Math.abs(thermalDoc.getPage(0).getWidth() - 226.77) < 1);

  // Multipage invoice (30 items)
  const large = makeSampleInvoice(30);
  const multiBytes = await renderInvoicePdf(large, null, 'a4');
  const multiDoc = await PDFDocument.load(multiBytes);
  assert.ok(multiDoc.getPageCount() >= 2, `Expected >=2 pages for 30 items, got ${multiDoc.getPageCount()}`);
});
