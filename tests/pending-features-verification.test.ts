import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { PDFDocument } from 'pdf-lib';
import { renderProductCataloguePdf, renderTabularPdf } from '../lib/exports/tabular-pdf';
import { DEFAULT_TEMPLATES, resolveThemeTokens, buildThemeCssVars } from '../lib/themes/templates';

test('WebP image converts via sharp to valid PNG and embeds into PDF', async () => {
  const webpBuffer = await sharp({
    create: { width: 120, height: 120, channels: 3, background: { r: 106, g: 13, b: 42 } },
  })
    .webp()
    .toBuffer();

  assert.equal(webpBuffer.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(webpBuffer.subarray(8, 12).toString('ascii'), 'WEBP');

  const pngBuffer = await sharp(webpBuffer).png().toBuffer();
  assert.equal(pngBuffer[0], 0x89);
  assert.equal(pngBuffer[1], 0x50);

  const pdfBytes = await renderProductCataloguePdf({
    store: { storeName: 'Verification Store', addressLine: 'Chennai, TN', phone: '+91 98401 11001' },
    title: 'Product Catalogue',
    subtitle: '1 product',
    generatedAt: '2026-11-30 04:00 IST',
    orientation: 'landscape',
    items: [
      {
        name: 'Italian Marble Floor Tile',
        sku: 'RH-001',
        category: 'Floor Tiles',
        sellingPrice: 'Rs. 1,450.00',
        unit: 'box',
        image: { bytes: new Uint8Array(pngBuffer), kind: 'png' },
      },
    ],
  });

  const doc = await PDFDocument.load(pdfBytes);
  assert.equal(doc.getPageCount(), 1);
  assert.ok(pdfBytes.byteLength > 1000);
});

test('Tabular PDF renders compact report without images', async () => {
  const pdfBytes = await renderTabularPdf({
    storeName: 'Arctic Living',
    store: { storeName: 'Arctic Living', addressLine: 'Bengaluru, KA' },
    title: 'Low-Stock & Reorder Report',
    subtitle: '2 items',
    generatedAt: '2026-11-30 04:00 IST',
    columns: [
      { header: 'SKU', widthRatio: 1 },
      { header: 'Product', widthRatio: 2 },
      { header: 'Status', widthRatio: 1 },
    ],
    rows: [
      ['AL-004', 'Modern Wall Hung Basin', 'LOW STOCK'],
      ['AL-009', 'Glass Shower Partition', 'OUT OF STOCK'],
    ],
  });
  const doc = await PDFDocument.load(pdfBytes);
  assert.equal(doc.getPageCount(), 1);
});

test('All 8 storefront templates resolve distinct palettes and CSS variables', () => {
  assert.equal(DEFAULT_TEMPLATES.length, 8);
  const primaries = new Set<string>();
  for (const tpl of DEFAULT_TEMPLATES) {
    const resolved = resolveThemeTokens({ templateId: tpl.id, paletteId: tpl.defaultPalette.id });
    const vars = buildThemeCssVars(resolved);
    assert.equal(resolved.templateId, tpl.id);
    assert.ok(Object.keys(vars).length >= 10);
    primaries.add(resolved.palette.primary);
  }
  assert.ok(primaries.size >= 7);
});
