/**
 * Centralized invoice PDF renderer (pdf-lib + @pdf-lib/fontkit).
 * Supports A4 (default), A5, and 80mm Thermal Receipt formats, Unicode Rupee glyph (₹),
 * multipage table continuation, amount in words, and store-specific branding.
 */
import fs from 'node:fs';
import path from 'node:path';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';
import {
  amountInWordsINR,
  formatGstRate,
  formatPlainInr,
  formatQuantity,
  gstBreakdownByRate,
  isTaxInvoiceDocument,
} from '@/lib/invoices/invoice-math';
import type { InvoiceData } from '@/lib/invoices/invoice-data';

export type InvoicePdfFormat = 'a4' | 'a5' | 'thermal';

export interface InvoiceLogo {
  bytes: Uint8Array;
  kind: 'png' | 'jpg';
}

const BURGUNDY = rgb(0x6a / 255, 0x0d / 255, 0x2a / 255);
const CREAM = rgb(0xff / 255, 0xf4 / 255, 0xe6 / 255);
const GOLD = rgb(0xc9 / 255, 0xa4 / 255, 0x5c / 255);
const INK = rgb(0.12, 0.1, 0.1);
const MUTED = rgb(0.42, 0.38, 0.38);
const LINE = rgb(0.84, 0.79, 0.72);
const SOFT_BG = rgb(0.97, 0.96, 0.95);

let cachedRegularFont: Uint8Array | null | undefined;
let cachedBoldFont: Uint8Array | null | undefined;

function loadBundledFonts(): { regular: Uint8Array | null; bold: Uint8Array | null } {
  if (cachedRegularFont === undefined) {
    try {
      const regPath = path.join(process.cwd(), 'lib', 'invoices', 'fonts', 'arial.ttf');
      const boldPath = path.join(process.cwd(), 'lib', 'invoices', 'fonts', 'arialbd.ttf');
      cachedRegularFont = fs.existsSync(regPath) ? new Uint8Array(fs.readFileSync(regPath)) : null;
      cachedBoldFont = fs.existsSync(boldPath) ? new Uint8Array(fs.readFileSync(boldPath)) : null;
    } catch {
      cachedRegularFont = null;
      cachedBoldFont = null;
    }
  }
  return { regular: cachedRegularFont ?? null, bold: cachedBoldFont ?? null };
}

/** Sanitizes text for the active font (preserves Unicode when TTF is embedded, falls back to WinAnsi ASCII otherwise). */
export function toPdfText(value: string, unicodeEnabled = false): string {
  if (unicodeEnabled) {
    // Strip control characters and characters outside BMP that might not be in Arial
    return value.replace(/[\x00-\x1F\x7F]/g, ' ');
  }
  return value.replace(/₹/g, 'Rs. ').replace(/[^\x20-\x7E]/g, '?');
}

function safeWidth(font: PDFFont, textValue: string, size: number, unicodeEnabled: boolean): number {
  try {
    return font.widthOfTextAtSize(toPdfText(textValue, unicodeEnabled), size);
  } catch {
    return font.widthOfTextAtSize(toPdfText(textValue, false), size);
  }
}

/** Greedy word wrap. Words longer than maxWidth are cut at character level. */
export function wrapText(
  text: string,
  font: PDFFont,
  size: number,
  maxWidth: number,
  unicodeEnabled = false,
): string[] {
  const words = toPdfText(text, unicodeEnabled).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  const pushWord = (word: string) => {
    let rest = word;
    while (safeWidth(font, rest, size, unicodeEnabled) > maxWidth && rest.length > 1) {
      let cut = rest.length - 1;
      while (cut > 1 && safeWidth(font, rest.slice(0, cut), size, unicodeEnabled) > maxWidth) cut -= 1;
      if (current) {
        lines.push(current);
        current = '';
      }
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut);
    }
    const candidate = current ? `${current} ${rest}` : rest;
    if (current && safeWidth(font, candidate, size, unicodeEnabled) > maxWidth) {
      lines.push(current);
      current = rest;
    } else {
      current = candidate;
    }
  };
  for (const word of words) pushWord(word);
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

function formatDateOnly(isoDate: string): string {
  const [year, month, day] = isoDate.split('-');
  return year && month && day ? `${day}-${month}-${year}` : isoDate;
}

function formatTimestamp(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('day')}-${get('month')}-${get('year')} ${get('hour')}:${get('minute')} IST`;
}

const CHANNEL_LABEL: Record<InvoiceData['channel'], string> = {
  online: 'Online Store',
  pos: 'Point of Sale',
};

const PAYMENT_LABEL: Record<InvoiceData['paymentMethod'], string> = {
  online: 'Online Payment',
  cash: 'Cash',
  credit: 'Store Credit',
};

const STATUS_LABEL: Record<string, string> = {
  PAID: 'Paid',
  PARTIALLY_REFUNDED: 'Partially Refunded',
  REFUNDED: 'Refunded',
  PENDING: 'Pending',
  CASH_PENDING: 'Cash Pending',
  PROCESSING: 'Processing',
  FAILED: 'Failed',
  EXPIRED: 'Expired',
};

interface PageSpec {
  width: number;
  height: number;
  margin: number;
  right: number;
  isA5: boolean;
}

interface Cursor {
  doc: PDFDocument;
  page: PDFPage;
  y: number;
  regular: PDFFont;
  bold: PDFFont;
  unicode: boolean;
  spec: PageSpec;
}

function inr(paise: number, unicode: boolean): string {
  return `${unicode ? '₹' : 'Rs. '}${formatPlainInr(paise)}`;
}

function drawText(
  page: PDFPage,
  value: string,
  x: number,
  y: number,
  size: number,
  font: PDFFont,
  unicode: boolean,
  color = INK,
  align: 'left' | 'right' | 'center' = 'left',
) {
  let clean = toPdfText(value, unicode);
  let width: number;
  try {
    width = font.widthOfTextAtSize(clean, size);
  } catch {
    clean = toPdfText(value, false);
    width = font.widthOfTextAtSize(clean, size);
  }
  const drawX = align === 'right' ? x - width : align === 'center' ? x - width / 2 : x;
  page.drawText(clean, { x: drawX, y, size, font, color });
}

function drawHeader(c: Cursor, data: InvoiceData, logo: InvoiceLogo | null, image: PDFImage | null) {
  const { page, regular, bold, unicode, spec } = c;
  const headerH = spec.isA5 ? 102 : 118;
  const topY = spec.height;
  page.drawRectangle({ x: 0, y: topY - headerH, width: spec.width, height: headerH, color: BURGUNDY });
  page.drawRectangle({ x: 0, y: topY - headerH - 3, width: spec.width, height: 3, color: GOLD });

  let nameX = spec.margin;
  if (logo && image) {
    const box = spec.isA5 ? 42 : 52;
    const dims = image.scaleToFit(box, box);
    page.drawImage(image, {
      x: spec.margin,
      y: topY - 22 - dims.height,
      width: dims.width,
      height: dims.height,
    });
    nameX = spec.margin + box + 12;
  }

  const leftMaxWidth = spec.width - nameX - (spec.isA5 ? 130 : 175);
  const nameSize = spec.isA5 ? 13 : 16;
  let ly = topY - 28;
  for (const line of wrapText(data.store.name, bold, nameSize, leftMaxWidth, unicode).slice(0, 2)) {
    drawText(page, line, nameX, ly, nameSize, bold, unicode, CREAM);
    ly -= nameSize + 3;
  }

  const metaSize = spec.isA5 ? 7.5 : 8.5;
  const addrJoined = data.store.addressLines.join(', ');
  if (addrJoined) {
    for (const line of wrapText(addrJoined, regular, metaSize, leftMaxWidth, unicode).slice(0, 2)) {
      drawText(page, line, nameX, ly, metaSize, regular, unicode, CREAM);
      ly -= metaSize + 2.5;
    }
  }
  drawText(page, `GSTIN: ${data.store.gstin ?? 'Not Registered'}`, nameX, ly, metaSize, regular, unicode, CREAM);
  ly -= metaSize + 2.5;
  const contact = [data.store.phone, data.store.email].filter(Boolean).join('  |  ');
  if (contact) {
    for (const line of wrapText(contact, regular, metaSize, leftMaxWidth, unicode).slice(0, 1)) {
      drawText(page, line, nameX, ly, metaSize, regular, unicode, CREAM);
    }
  }

  const isTax = isTaxInvoiceDocument(data.store.gstin, data.totals.taxPaise);
  const docTitle = isTax ? 'TAX INVOICE' : 'BILL / RECEIPT';
  drawText(page, docTitle, spec.right, topY - 28, spec.isA5 ? 12 : 15, bold, unicode, GOLD, 'right');
  drawText(page, `Invoice: ${data.invoiceNumber}`, spec.right, topY - 45, spec.isA5 ? 8 : 9, bold, unicode, CREAM, 'right');
  drawText(page, `Date: ${formatDateOnly(data.invoiceDate)}`, spec.right, topY - 58, spec.isA5 ? 7.5 : 8.5, regular, unicode, CREAM, 'right');
  drawText(page, `Order: ${data.orderNumber}`, spec.right, topY - 71, spec.isA5 ? 7.5 : 8.5, regular, unicode, CREAM, 'right');

  c.y = topY - headerH - 18;
}

function drawInfoBlock(c: Cursor, data: InvoiceData) {
  const { page, regular, bold, unicode, spec } = c;
  const top = c.y;
  const leftX = spec.margin;
  const midX = spec.isA5 ? spec.width * 0.52 : 318;
  const leftMaxW = midX - leftX - 16;

  drawText(page, 'BILL TO', leftX, top, 7.5, bold, unicode, BURGUNDY);
  let y = top - 13;
  for (const line of wrapText(data.customer.name, bold, spec.isA5 ? 9 : 10, leftMaxW, unicode)) {
    drawText(page, line, leftX, y, spec.isA5 ? 9 : 10, bold, unicode);
    y -= 12;
  }
  const sz = spec.isA5 ? 7.5 : 8.5;
  if (data.customer.mobile) {
    drawText(page, `Phone: ${data.customer.mobile}`, leftX, y, sz, regular, unicode);
    y -= 11;
  }
  if (data.customer.email) {
    drawText(page, `Email: ${data.customer.email}`, leftX, y, sz, regular, unicode);
    y -= 11;
  }
  if (data.fulfilment === 'delivery' && data.deliveryAddress) {
    for (const line of wrapText(`Deliver to: ${data.deliveryAddress}`, regular, sz, leftMaxW, unicode)) {
      drawText(page, line, leftX, y, sz, regular, unicode);
      y -= 11;
    }
  }

  const rows: [string, string][] = [
    ['Order Date', formatTimestamp(data.orderDate)],
    ['Channel', CHANNEL_LABEL[data.channel]],
    ['Payment', `${PAYMENT_LABEL[data.paymentMethod]}${data.paymentProvider === 'razorpay' ? ' (Razorpay)' : ''}`],
    ['Status', STATUS_LABEL[data.paymentStatus] ?? data.paymentStatus.replace(/_/g, ' ')],
  ];
  if (data.couponCode) rows.push(['Coupon', data.couponCode]);
  let ry = top - 13;
  for (const [label, value] of rows) {
    drawText(page, label, midX, ry, sz, regular, unicode, MUTED);
    drawText(page, value, spec.right, ry, sz, bold, unicode, INK, 'right');
    ry -= 12;
  }
  c.y = Math.min(y, ry) - 12;
}

interface ColSpec {
  no: number;
  desc: number;
  descRight: number;
  qty: number;
  unit: number;
  disc: number | null;
  taxable: number;
  gst: number;
  amount: number;
}

function getColumns(spec: PageSpec): ColSpec {
  if (spec.isA5) {
    // A5 width 419.53, margin 24, right 395.53
    return {
      no: spec.margin,
      desc: spec.margin + 16,
      descRight: 178,
      qty: 204,
      unit: 248,
      disc: null,
      taxable: 298,
      gst: 344,
      amount: spec.right,
    };
  }
  // A4 width 595.28, margin 34, right 561.28 — generous non-overlapping widths
  return {
    no: spec.margin,
    desc: spec.margin + 20,
    descRight: 244,
    qty: 274,
    unit: 332,
    disc: 382,
    taxable: 444,
    gst: 500,
    amount: spec.right,
  };
}

function drawTableHeader(c: Cursor, cols: ColSpec) {
  const { page, bold, unicode, spec } = c;
  const h = 19;
  page.drawRectangle({ x: spec.margin, y: c.y - 6, width: spec.right - spec.margin, height: h, color: CREAM });
  const y = c.y;
  const sz = spec.isA5 ? 7 : 8;
  drawText(page, '#', cols.no + 2, y, sz, bold, unicode, BURGUNDY);
  drawText(page, 'Item / SKU / HSN', cols.desc, y, sz, bold, unicode, BURGUNDY);
  drawText(page, 'Qty', cols.qty, y, sz, bold, unicode, BURGUNDY, 'right');
  drawText(page, 'Rate', cols.unit, y, sz, bold, unicode, BURGUNDY, 'right');
  if (cols.disc !== null) drawText(page, 'Disc', cols.disc, y, sz, bold, unicode, BURGUNDY, 'right');
  drawText(page, 'Taxable', cols.taxable, y, sz, bold, unicode, BURGUNDY, 'right');
  drawText(page, 'GST', cols.gst, y, sz, bold, unicode, BURGUNDY, 'right');
  drawText(page, 'Amount', cols.amount, y, sz, bold, unicode, BURGUNDY, 'right');
  c.y -= 22;
}

function newPage(c: Cursor): void {
  c.page = c.doc.addPage([c.spec.width, c.spec.height]);
  c.y = c.spec.height - c.spec.margin - 8;
}

function drawLines(c: Cursor, data: InvoiceData) {
  const { regular, bold, unicode, spec } = c;
  const cols = getColumns(spec);
  drawTableHeader(c, cols);

  const nameSize = spec.isA5 ? 7.5 : 8.5;
  const detailSize = spec.isA5 ? 6.5 : 7;
  const numSize = spec.isA5 ? 7 : 8;

  data.lines.forEach((line, index) => {
    const descWidth = cols.descRight - cols.desc;
    const nameLines = wrapText(line.name, bold, nameSize, descWidth, unicode);
    const detailParts = [
      line.variantLabel,
      `SKU ${line.sku}`,
      line.hsnCode ? `HSN ${line.hsnCode}` : null,
    ].filter(Boolean) as string[];
    const detailLines = wrapText(detailParts.join(' | '), regular, detailSize, descWidth, unicode);
    const rowHeight = Math.max(22, nameLines.length * (nameSize + 2) + detailLines.length * (detailSize + 2) + 8);

    if (c.y - rowHeight < 76) {
      newPage(c);
      drawTableHeader(c, cols);
    }

    let y = c.y;
    drawText(c.page, String(index + 1), cols.no + 2, y, numSize, regular, unicode, MUTED);
    for (const nameLine of nameLines) {
      drawText(c.page, nameLine, cols.desc, y, nameSize, bold, unicode);
      y -= nameSize + 2;
    }
    for (const detail of detailLines) {
      drawText(c.page, detail, cols.desc, y, detailSize, regular, unicode, MUTED);
      y -= detailSize + 2;
    }

    const top = c.y;
    drawText(c.page, formatQuantity(line.quantity), cols.qty, top, numSize, regular, unicode, INK, 'right');
    drawText(c.page, inr(line.unitPricePaise, unicode), cols.unit, top, numSize, regular, unicode, INK, 'right');
    if (cols.disc !== null) {
      drawText(c.page, inr(line.discountPaise, unicode), cols.disc, top, numSize, regular, unicode, INK, 'right');
    }
    drawText(c.page, inr(line.taxablePaise, unicode), cols.taxable, top, numSize, regular, unicode, INK, 'right');
    drawText(c.page, inr(line.taxPaise, unicode), cols.gst, top, numSize, regular, unicode, INK, 'right');
    drawText(c.page, formatGstRate(line.gstRateBps), cols.gst, top - (numSize + 2), detailSize, regular, unicode, MUTED, 'right');
    drawText(c.page, inr(line.lineTotalPaise, unicode), cols.amount, top, numSize, bold, unicode, INK, 'right');

    c.y -= rowHeight;
    c.page.drawLine({
      start: { x: spec.margin, y: c.y + 4 },
      end: { x: spec.right, y: c.y + 4 },
      thickness: 0.4,
      color: LINE,
    });
  });
  c.y -= 10;
}

function drawSummary(c: Cursor, data: InvoiceData) {
  const { regular, bold, unicode, spec } = c;
  const gstRows = gstBreakdownByRate(data.lines);
  const neededHeight = Math.max(170, gstRows.length * 14 + 115);
  if (c.y < neededHeight + 60) newPage(c);

  const page = c.page;
  const top = c.y;
  const leftW = spec.isA5 ? 185 : 268;

  drawText(page, 'GST BREAKDOWN', spec.margin, top, 7.5, bold, unicode, BURGUNDY);
  const gCols = spec.isA5
    ? { rate: spec.margin + 2, taxable: spec.margin + 78, cgst: spec.margin + 118, sgst: spec.margin + 154, total: spec.margin + leftW - 2 }
    : { rate: spec.margin + 4, taxable: spec.margin + 106, cgst: spec.margin + 162, sgst: spec.margin + 214, total: spec.margin + leftW - 4 };

  let y = top - 13;
  page.drawRectangle({ x: spec.margin, y: y - 4, width: leftW, height: 15, color: CREAM });
  const gSz = spec.isA5 ? 6.5 : 7.5;
  drawText(page, 'Rate', gCols.rate, y, gSz, bold, unicode, BURGUNDY);
  drawText(page, 'Taxable', gCols.taxable, y, gSz, bold, unicode, BURGUNDY, 'right');
  drawText(page, 'CGST', gCols.cgst, y, gSz, bold, unicode, BURGUNDY, 'right');
  drawText(page, 'SGST', gCols.sgst, y, gSz, bold, unicode, BURGUNDY, 'right');
  drawText(page, 'GST', gCols.total, y, gSz, bold, unicode, BURGUNDY, 'right');
  y -= 15;

  for (const row of gstRows) {
    drawText(page, formatGstRate(row.rateBps), gCols.rate, y, gSz, regular, unicode);
    drawText(page, inr(row.taxablePaise, unicode), gCols.taxable, y, gSz, regular, unicode, INK, 'right');
    drawText(page, inr(row.cgstPaise, unicode), gCols.cgst, y, gSz, regular, unicode, INK, 'right');
    drawText(page, inr(row.sgstPaise, unicode), gCols.sgst, y, gSz, regular, unicode, INK, 'right');
    drawText(page, inr(row.taxPaise, unicode), gCols.total, y, gSz, bold, unicode, INK, 'right');
    y -= 12;
  }

  y -= 6;
  const words = amountInWordsINR(data.totals.totalPaise);
  const wordsLines = wrapText(words, bold, spec.isA5 ? 7 : 8, leftW - 10, unicode);
  const boxH = wordsLines.length * 10 + 18;
  page.drawRectangle({ x: spec.margin, y: y - boxH + 10, width: leftW, height: boxH, color: SOFT_BG });
  drawText(page, 'AMOUNT IN WORDS', spec.margin + 6, y, 6.5, bold, unicode, MUTED);
  y -= 11;
  for (const wl of wordsLines) {
    drawText(page, wl, spec.margin + 6, y, spec.isA5 ? 7 : 8, bold, unicode, INK);
    y -= 10;
  }

  // Totals on the right
  const t = data.totals;
  const totalRows: [string, number, 'normal' | 'discount'][] = [
    ['Subtotal', t.subtotalPaise, 'normal'],
    ['Discount', -t.discountPaise, 'discount'],
    ['Taxable Amount', t.taxablePaise, 'normal'],
    ['Total GST', t.taxPaise, 'normal'],
  ];
  if (t.deliveryPaise > 0) totalRows.push(['Delivery', t.deliveryPaise, 'normal']);

  let ty = top;
  const boxX = spec.margin + leftW + 18;
  const tSz = spec.isA5 ? 8 : 9;
  for (const [label, value, kind] of totalRows) {
    const shown = kind === 'discount' ? `-${inr(Math.abs(value), unicode)}` : inr(value, unicode);
    drawText(page, label, boxX, ty, tSz, regular, unicode, MUTED);
    drawText(page, shown, spec.right, ty, tSz, regular, unicode, INK, 'right');
    ty -= 14;
  }

  page.drawRectangle({ x: boxX - 6, y: ty - 7, width: spec.right - boxX + 12, height: 24, color: BURGUNDY });
  drawText(page, 'Grand Total', boxX, ty + 1, spec.isA5 ? 9 : 10, bold, unicode, CREAM);
  drawText(page, inr(t.totalPaise, unicode), spec.right, ty + 1, spec.isA5 ? 9 : 10, bold, unicode, GOLD, 'right');
  ty -= 26;

  if (data.refundedPaise > 0) {
    drawText(page, 'Refunded', boxX, ty, tSz, regular, unicode, MUTED);
    drawText(page, inr(data.refundedPaise, unicode), spec.right, ty, tSz, regular, unicode, INK, 'right');
    ty -= 13;
    drawText(page, 'Net Paid', boxX, ty, tSz, bold, unicode);
    drawText(page, inr(t.totalPaise - data.refundedPaise, unicode), spec.right, ty, tSz, bold, unicode, INK, 'right');
    ty -= 13;
  }

  c.y = Math.min(y, ty) - 14;
}

function drawFooters(doc: PDFDocument, regular: PDFFont, bold: PDFFont, unicode: boolean, spec: PageSpec, storeName: string) {
  const pages = doc.getPages();
  pages.forEach((page, index) => {
    page.drawLine({ start: { x: spec.margin, y: 42 }, end: { x: spec.right, y: 42 }, thickness: 0.6, color: GOLD });
    drawText(page, `For ${storeName} — Computer-generated document.`, spec.margin, 30, 7, regular, unicode, MUTED);
    drawText(page, 'Powered by ZENTRO Networks', spec.width / 2, 18, 7.5, bold, unicode, MUTED, 'center');
    drawText(page, `Page ${index + 1} of ${pages.length}`, spec.right, 30, 7, regular, unicode, MUTED, 'right');
  });
}

async function renderThermalPdf(
  doc: PDFDocument,
  data: InvoiceData,
  logo: InvoiceLogo | null,
  image: PDFImage | null,
  regular: PDFFont,
  bold: PDFFont,
  unicode: boolean,
): Promise<Uint8Array> {
  const width = 226.77; // 80mm
  const margin = 10;
  const right = width - margin;
  const usableW = width - margin * 2;

  const estHeight = 290 + data.lines.length * 30 + (logo && image ? 42 : 0);
  const page = doc.addPage([width, Math.max(360, estHeight)]);
  let y = page.getHeight() - 16;

  if (logo && image) {
    const dims = image.scaleToFit(40, 32);
    page.drawImage(image, { x: (width - dims.width) / 2, y: y - dims.height, width: dims.width, height: dims.height });
    y -= dims.height + 8;
  }

  for (const line of wrapText(data.store.name, bold, 10, usableW, unicode)) {
    drawText(page, line, width / 2, y, 10, bold, unicode, INK, 'center');
    y -= 12;
  }
  const addr = data.store.addressLines.join(', ');
  if (addr) {
    for (const line of wrapText(addr, regular, 6.5, usableW, unicode)) {
      drawText(page, line, width / 2, y, 6.5, regular, unicode, MUTED, 'center');
      y -= 8.5;
    }
  }
  if (data.store.gstin) {
    drawText(page, `GSTIN: ${data.store.gstin}`, width / 2, y, 6.5, bold, unicode, INK, 'center');
    y -= 9;
  }

  const isTax = isTaxInvoiceDocument(data.store.gstin, data.totals.taxPaise);
  page.drawLine({ start: { x: margin, y: y + 2 }, end: { x: right, y: y + 2 }, thickness: 0.6, color: INK });
  y -= 8;
  drawText(page, isTax ? 'TAX INVOICE' : 'BILL / RECEIPT', width / 2, y, 8.5, bold, unicode, INK, 'center');
  y -= 11;

  const meta: [string, string][] = [
    ['No:', data.invoiceNumber],
    ['Date:', formatDateOnly(data.invoiceDate)],
    ['Order:', data.orderNumber],
    ['Customer:', data.customer.name],
    ['Payment:', `${PAYMENT_LABEL[data.paymentMethod]} (${STATUS_LABEL[data.paymentStatus] ?? data.paymentStatus})`],
  ];
  for (const [k, v] of meta) {
    drawText(page, k, margin, y, 7, regular, unicode, MUTED);
    drawText(page, v, right, y, 7, bold, unicode, INK, 'right');
    y -= 9.5;
  }

  page.drawLine({ start: { x: margin, y: y + 2 }, end: { x: right, y: y + 2 }, thickness: 0.5, color: LINE });
  y -= 8;
  drawText(page, 'Item', margin, y, 7, bold, unicode);
  drawText(page, 'Amount', right, y, 7, bold, unicode, INK, 'right');
  y -= 10;

  data.lines.forEach((line, idx) => {
    for (const nl of wrapText(`${idx + 1}. ${line.name}`, bold, 7, usableW - 4, unicode).slice(0, 2)) {
      drawText(page, nl, margin, y, 7, bold, unicode);
      y -= 9;
    }
    const qtyRate = `${formatQuantity(line.quantity)} x ${inr(line.unitPricePaise, unicode)}`;
    drawText(page, qtyRate, margin + 6, y, 6.5, regular, unicode, MUTED);
    drawText(page, inr(line.lineTotalPaise, unicode), right, y, 7, bold, unicode, INK, 'right');
    y -= 10.5;
  });

  page.drawLine({ start: { x: margin, y: y + 3 }, end: { x: right, y: y + 3 }, thickness: 0.5, color: LINE });
  y -= 8;
  const t = data.totals;
  const sumRows: [string, string][] = [
    ['Subtotal', inr(t.subtotalPaise, unicode)],
    ['Discount', `-${inr(t.discountPaise, unicode)}`],
    ['Total GST', inr(t.taxPaise, unicode)],
  ];
  for (const [k, v] of sumRows) {
    drawText(page, k, margin, y, 7, regular, unicode, MUTED);
    drawText(page, v, right, y, 7, regular, unicode, INK, 'right');
    y -= 9.5;
  }

  drawText(page, 'GRAND TOTAL', margin, y, 8.5, bold, unicode, INK);
  drawText(page, inr(t.totalPaise, unicode), right, y, 8.5, bold, unicode, INK, 'right');
  y -= 12;

  for (const wl of wrapText(amountInWordsINR(t.totalPaise), regular, 6.5, usableW, unicode)) {
    drawText(page, wl, margin, y, 6.5, regular, unicode, MUTED);
    y -= 8.5;
  }

  y -= 6;
  drawText(page, 'Powered by ZENTRO Networks', width / 2, y, 6.5, bold, unicode, MUTED, 'center');
  return doc.save();
}

/** Renders an invoice PDF in A4 (default), A5, or 80mm thermal format. */
export async function renderInvoicePdf(
  data: InvoiceData,
  logo: InvoiceLogo | null,
  format: InvoicePdfFormat = 'a4',
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Invoice ${data.invoiceNumber}`);
  doc.setAuthor(data.store.name);
  doc.setSubject(`Order ${data.orderNumber}`);
  doc.setProducer('ZENTRO BuildMart');
  doc.setCreator('ZENTRO BuildMart');

  let regular: PDFFont;
  let bold: PDFFont;
  let unicode = false;

  const fonts = loadBundledFonts();
  if (fonts.regular && fonts.bold) {
    doc.registerFontkit(fontkit);
    regular = await doc.embedFont(fonts.regular, { subset: true });
    bold = await doc.embedFont(fonts.bold, { subset: true });
    unicode = true;
  } else {
    regular = await doc.embedFont(StandardFonts.Helvetica);
    bold = await doc.embedFont(StandardFonts.HelveticaBold);
  }

  const image = logo
    ? logo.kind === 'png'
      ? await doc.embedPng(logo.bytes)
      : await doc.embedJpg(logo.bytes)
    : null;

  if (format === 'thermal') {
    return renderThermalPdf(doc, data, logo, image, regular, bold, unicode);
  }

  const spec: PageSpec =
    format === 'a5'
      ? { width: 419.53, height: 595.28, margin: 24, right: 419.53 - 24, isA5: true }
      : { width: 595.28, height: 841.89, margin: 34, right: 595.28 - 34, isA5: false };

  const page = doc.addPage([spec.width, spec.height]);
  const c: Cursor = { doc, page, y: spec.height - 140, regular, bold, unicode, spec };
  drawHeader(c, data, logo, image);
  drawInfoBlock(c, data);
  drawLines(c, data);
  drawSummary(c, data);
  drawFooters(doc, regular, bold, unicode, spec, data.store.name);
  return doc.save();
}
