import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';
import { toPdfText, wrapText, type InvoiceLogo } from '@/lib/invoices/invoice-pdf';

const BURGUNDY = rgb(106 / 255, 13 / 255, 42 / 255);
const CREAM = rgb(255 / 255, 244 / 255, 230 / 255);
const GOLD = rgb(201 / 255, 164 / 255, 92 / 255);
const INK = rgb(59 / 255, 37 / 255, 41 / 255);
const MUTED = rgb(110 / 255, 92 / 255, 98 / 255);
const LINE = rgb(225 / 255, 212 / 255, 200 / 255);

export interface PdfStoreHeader {
  storeName: string;
  addressLine?: string | null;
  phone?: string | null;
  email?: string | null;
  gstin?: string | null;
  logo?: InvoiceLogo | null;
  includeContact?: boolean;
}

export interface PdfTableColumn {
  header: string;
  widthRatio: number;
  align?: 'left' | 'right';
}

export interface PdfSummaryItem {
  label: string;
  value: string;
}

export interface TabularPdfInput {
  storeName: string;
  store?: PdfStoreHeader;
  title: string;
  subtitle?: string;
  generatedAt: string;
  orientation?: 'portrait' | 'landscape';
  summary?: PdfSummaryItem[];
  columns: PdfTableColumn[];
  rows: string[][];
}

export interface ProductCataloguePdfCard {
  name: string;
  sku?: string;
  category?: string;
  brand?: string;
  sellingPrice?: string;
  purchasePrice?: string;
  stockText?: string;
  unit?: string;
  description?: string;
  variantsText?: string;
  image?: InvoiceLogo | null;
}

export interface ProductCataloguePdfInput {
  store: PdfStoreHeader;
  title: string;
  subtitle?: string;
  generatedAt: string;
  orientation?: 'portrait' | 'landscape';
  items: ProductCataloguePdfCard[];
}

function truncateToFit(text: string, font: PDFFont, size: number, maxWidth: number): string {
  const safe = toPdfText(text);
  if (font.widthOfTextAtSize(safe, size) <= maxWidth) return safe;
  let out = safe;
  while (out.length > 1 && font.widthOfTextAtSize(`${out}...`, size) > maxWidth) {
    out = out.slice(0, -1);
  }
  return out.length > 0 ? `${out}...` : '';
}

async function embedLogo(doc: PDFDocument, logo: InvoiceLogo | null | undefined): Promise<PDFImage | null> {
  if (!logo) return null;
  try {
    return logo.kind === 'png' ? await doc.embedPng(logo.bytes) : await doc.embedJpg(logo.bytes);
  } catch {
    return null;
  }
}

function drawStoreBanner(
  page: PDFPage,
  pageWidth: number,
  pageHeight: number,
  margin: number,
  regular: PDFFont,
  bold: PDFFont,
  store: PdfStoreHeader,
  logoImage: PDFImage | null,
  title: string,
  subtitle: string | undefined,
  generatedAt: string,
  isFirst: boolean,
): number {
  const bannerH = isFirst ? 82 : 44;
  page.drawRectangle({ x: 0, y: pageHeight - bannerH, width: pageWidth, height: bannerH, color: BURGUNDY });
  page.drawRectangle({ x: 0, y: pageHeight - bannerH - 2, width: pageWidth, height: 2, color: GOLD });

  let leftX = margin;
  if (isFirst && logoImage) {
    const dims = logoImage.scaleToFit(48, 48);
    page.drawImage(logoImage, {
      x: margin,
      y: pageHeight - 16 - dims.height,
      width: dims.width,
      height: dims.height,
    });
    leftX = margin + dims.width + 12;
  }

  page.drawText(toPdfText(store.storeName), {
    x: leftX,
    y: pageHeight - (isFirst ? 28 : 26),
    size: isFirst ? 15 : 11.5,
    font: bold,
    color: CREAM,
  });

  if (isFirst) {
    let infoY = pageHeight - 43;
    if (store.includeContact !== false) {
      if (store.addressLine) {
        page.drawText(truncateToFit(store.addressLine, regular, 8.5, pageWidth * 0.52), {
          x: leftX,
          y: infoY,
          size: 8.5,
          font: regular,
          color: CREAM,
        });
        infoY -= 12;
      }
      const contactLine = [
        store.phone ? `Tel: ${store.phone}` : null,
        store.email,
        store.gstin ? `GSTIN: ${store.gstin}` : null,
      ]
        .filter(Boolean)
        .join('  |  ');
      if (contactLine) {
        page.drawText(truncateToFit(contactLine, regular, 8, pageWidth * 0.55), {
          x: leftX,
          y: infoY,
          size: 8,
          font: regular,
          color: CREAM,
        });
      }
    }

    const titleClean = toPdfText(title);
    const titleW = bold.widthOfTextAtSize(titleClean, 13);
    page.drawText(titleClean, {
      x: Math.max(margin, pageWidth - margin - titleW),
      y: pageHeight - 28,
      size: 13,
      font: bold,
      color: GOLD,
    });

    const genText = toPdfText(`Generated: ${generatedAt}`);
    const genW = regular.widthOfTextAtSize(genText, 8);
    page.drawText(genText, {
      x: Math.max(margin, pageWidth - margin - genW),
      y: pageHeight - 43,
      size: 8,
      font: regular,
      color: CREAM,
    });

    if (subtitle) {
      const subClean = toPdfText(subtitle);
      const subW = regular.widthOfTextAtSize(subClean, 8.5);
      page.drawText(subClean, {
        x: Math.max(margin, pageWidth - margin - subW),
        y: pageHeight - 56,
        size: 8.5,
        font: regular,
        color: CREAM,
      });
    }
  } else {
    const cont = toPdfText(`${title} (continued)`);
    const contW = regular.widthOfTextAtSize(cont, 9);
    page.drawText(cont, {
      x: Math.max(margin, pageWidth - margin - contW),
      y: pageHeight - 26,
      size: 9,
      font: regular,
      color: GOLD,
    });
  }

  return pageHeight - bannerH - 16;
}

function drawDocumentFooters(doc: PDFDocument, regular: PDFFont, pageWidth: number, margin: number) {
  const pages = doc.getPages();
  pages.forEach((page, idx) => {
    page.drawLine({
      start: { x: margin, y: 34 },
      end: { x: pageWidth - margin, y: 34 },
      thickness: 0.5,
      color: GOLD,
    });
    page.drawText('Powered by ZENTRO Networks', {
      x: margin,
      y: 20,
      size: 7.5,
      font: regular,
      color: MUTED,
    });
    const pg = `Page ${idx + 1} of ${pages.length}`;
    const pgW = regular.widthOfTextAtSize(pg, 7.5);
    page.drawText(pg, {
      x: pageWidth - margin - pgW,
      y: 20,
      size: 7.5,
      font: regular,
      color: MUTED,
    });
  });
}

export async function renderTabularPdf(input: TabularPdfInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const store: PdfStoreHeader = input.store ?? { storeName: input.storeName };
  doc.setTitle(toPdfText(`${store.storeName} - ${input.title}`));
  doc.setAuthor(toPdfText(store.storeName));
  doc.setProducer('ZENTRO Networks');
  doc.setCreator('ZENTRO Networks');

  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const logoImage = await embedLogo(doc, store.logo);

  const isPortrait = input.orientation === 'portrait';
  const pageWidth = isPortrait ? 595.28 : 841.89;
  const pageHeight = isPortrait ? 841.89 : 595.28;
  const margin = 36;
  const contentWidth = pageWidth - margin * 2;
  const totalRatio = input.columns.reduce((sum, c) => sum + c.widthRatio, 0) || 1;
  const colWidths = input.columns.map((c) => (c.widthRatio / totalRatio) * contentWidth);

  const drawTableHeader = (page: PDFPage, y: number): number => {
    page.drawRectangle({
      x: margin,
      y: y - 22,
      width: contentWidth,
      height: 22,
      color: CREAM,
      borderColor: LINE,
      borderWidth: 0.75,
    });
    let x = margin;
    input.columns.forEach((col, i) => {
      const w = colWidths[i]!;
      const label = truncateToFit(col.header, bold, 8, w - 10);
      const textW = bold.widthOfTextAtSize(label, 8);
      const tx = col.align === 'right' ? x + w - 6 - textW : x + 6;
      page.drawText(label, { x: tx, y: y - 15, size: 8, font: bold, color: BURGUNDY });
      x += w;
    });
    return y - 22;
  };

  let page = doc.addPage([pageWidth, pageHeight]);
  let cursorY = drawStoreBanner(
    page,
    pageWidth,
    pageHeight,
    margin,
    regular,
    bold,
    store,
    logoImage,
    input.title,
    input.subtitle,
    input.generatedAt,
    true,
  );

  // Optional summary strip
  if (input.summary && input.summary.length > 0) {
    const cols = Math.min(input.summary.length, isPortrait ? 3 : 6);
    const boxW = (contentWidth - (cols - 1) * 8) / cols;
    const boxH = 38;
    input.summary.slice(0, cols).forEach((item, i) => {
      const bx = margin + i * (boxW + 8);
      page.drawRectangle({
        x: bx,
        y: cursorY - boxH,
        width: boxW,
        height: boxH,
        color: CREAM,
        borderColor: LINE,
        borderWidth: 0.6,
      });
      page.drawText(truncateToFit(item.label, regular, 7, boxW - 12), {
        x: bx + 6,
        y: cursorY - 13,
        size: 7,
        font: regular,
        color: MUTED,
      });
      page.drawText(truncateToFit(item.value, bold, 10, boxW - 12), {
        x: bx + 6,
        y: cursorY - 28,
        size: 10,
        font: bold,
        color: BURGUNDY,
      });
    });
    cursorY -= boxH + 12;
  }

  cursorY = drawTableHeader(page, cursorY);
  const rowHeight = 20;
  const minY = 46;

  if (input.rows.length === 0) {
    page.drawText('No records matched the current export criteria.', {
      x: margin + 6,
      y: cursorY - 22,
      size: 9.5,
      font: regular,
      color: MUTED,
    });
  } else {
    input.rows.forEach((row, rIdx) => {
      if (cursorY - rowHeight < minY) {
        page = doc.addPage([pageWidth, pageHeight]);
        const topY = drawStoreBanner(
          page,
          pageWidth,
          pageHeight,
          margin,
          regular,
          bold,
          store,
          logoImage,
          input.title,
          input.subtitle,
          input.generatedAt,
          false,
        );
        cursorY = drawTableHeader(page, topY);
      }

      if (rIdx % 2 === 1) {
        page.drawRectangle({
          x: margin,
          y: cursorY - rowHeight,
          width: contentWidth,
          height: rowHeight,
          color: rgb(252 / 255, 248 / 255, 244 / 255),
        });
      }

      page.drawLine({
        start: { x: margin, y: cursorY - rowHeight },
        end: { x: margin + contentWidth, y: cursorY - rowHeight },
        thickness: 0.4,
        color: LINE,
      });

      let x = margin;
      input.columns.forEach((col, cIdx) => {
        const w = colWidths[cIdx]!;
        const cellText = truncateToFit(row[cIdx] ?? '', regular, 8, w - 10);
        const textW = regular.widthOfTextAtSize(cellText, 8);
        const tx = col.align === 'right' ? x + w - 6 - textW : x + 6;
        page.drawText(cellText, { x: tx, y: cursorY - 14, size: 8, font: regular, color: INK });
        x += w;
      });

      cursorY -= rowHeight;
    });
  }

  drawDocumentFooters(doc, regular, pageWidth, margin);
  return await doc.save();
}

export async function renderProductCataloguePdf(input: ProductCataloguePdfInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(toPdfText(`${input.store.storeName} - ${input.title}`));
  doc.setAuthor(toPdfText(input.store.storeName));
  doc.setProducer('ZENTRO Networks');
  doc.setCreator('ZENTRO Networks');

  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const logoImage = await embedLogo(doc, input.store.logo);

  const isPortrait = input.orientation !== 'landscape';
  const pageWidth = isPortrait ? 595.28 : 841.89;
  const pageHeight = isPortrait ? 841.89 : 595.28;
  const margin = 36;
  const contentWidth = pageWidth - margin * 2;
  const cols = isPortrait ? 1 : 2;
  const gap = 12;
  const cardW = (contentWidth - (cols - 1) * gap) / cols;
  const cardH = 112;
  const minY = 48;

  let page = doc.addPage([pageWidth, pageHeight]);
  let cursorY = drawStoreBanner(
    page,
    pageWidth,
    pageHeight,
    margin,
    regular,
    bold,
    input.store,
    logoImage,
    input.title,
    input.subtitle,
    input.generatedAt,
    true,
  );

  if (input.items.length === 0) {
    page.drawText('No products matched the selected export criteria.', {
      x: margin,
      y: cursorY - 24,
      size: 10,
      font: regular,
      color: MUTED,
    });
    drawDocumentFooters(doc, regular, pageWidth, margin);
    return await doc.save();
  }

  for (let i = 0; i < input.items.length; i += cols) {
    if (cursorY - cardH < minY) {
      page = doc.addPage([pageWidth, pageHeight]);
      cursorY = drawStoreBanner(
        page,
        pageWidth,
        pageHeight,
        margin,
        regular,
        bold,
        input.store,
        logoImage,
        input.title,
        input.subtitle,
        input.generatedAt,
        false,
      );
    }

    for (let c = 0; c < cols; c++) {
      const item = input.items[i + c];
      if (!item) break;
      const x = margin + c * (cardW + gap);
      const y = cursorY - cardH;

      page.drawRectangle({
        x,
        y,
        width: cardW,
        height: cardH,
        color: rgb(1, 1, 1),
        borderColor: LINE,
        borderWidth: 0.8,
      });

      const imgBoxSize = 86;
      const imgX = x + 12;
      const imgY = y + (cardH - imgBoxSize) / 2;
      page.drawRectangle({
        x: imgX,
        y: imgY,
        width: imgBoxSize,
        height: imgBoxSize,
        color: CREAM,
        borderColor: LINE,
        borderWidth: 0.5,
      });

      const embedded = await embedLogo(doc, item.image);
      if (embedded) {
        const dims = embedded.scaleToFit(imgBoxSize - 6, imgBoxSize - 6);
        page.drawImage(embedded, {
          x: imgX + (imgBoxSize - dims.width) / 2,
          y: imgY + (imgBoxSize - dims.height) / 2,
          width: dims.width,
          height: dims.height,
        });
      } else {
        page.drawText('No Image', {
          x: imgX + 22,
          y: imgY + imgBoxSize / 2 - 4,
          size: 8,
          font: regular,
          color: MUTED,
        });
      }

      const textX = imgX + imgBoxSize + 14;
      const textW = cardW - imgBoxSize - 36;
      let ty = y + cardH - 20;

      page.drawText(truncateToFit(item.name, bold, 10.5, textW), {
        x: textX,
        y: ty,
        size: 10.5,
        font: bold,
        color: BURGUNDY,
      });
      ty -= 14;

      const meta = [
        item.sku ? `SKU: ${item.sku}` : null,
        item.category,
        item.brand,
      ]
        .filter(Boolean)
        .join('  |  ');
      if (meta) {
        page.drawText(truncateToFit(meta, regular, 8, textW), {
          x: textX,
          y: ty,
          size: 8,
          font: regular,
          color: MUTED,
        });
        ty -= 13;
      }

      const priceParts = [
        item.sellingPrice ? `Price: ${item.sellingPrice}${item.unit ? ` / ${item.unit}` : ''}` : null,
        item.purchasePrice ? `Cost: ${item.purchasePrice}` : null,
        item.stockText ? `Stock: ${item.stockText}` : null,
      ].filter(Boolean);
      if (priceParts.length > 0) {
        page.drawText(truncateToFit(priceParts.join('   |   '), bold, 8.5, textW), {
          x: textX,
          y: ty,
          size: 8.5,
          font: bold,
          color: INK,
        });
        ty -= 13;
      }

      if (item.variantsText) {
        page.drawText(truncateToFit(`Variants: ${item.variantsText}`, regular, 7.8, textW), {
          x: textX,
          y: ty,
          size: 7.8,
          font: regular,
          color: INK,
        });
        ty -= 11;
      }

      if (item.description) {
        const lines = wrapText(item.description, regular, 7.5, textW).slice(0, 2);
        lines.forEach((ln) => {
          page.drawText(ln, { x: textX, y: ty, size: 7.5, font: regular, color: MUTED });
          ty -= 10;
        });
      }
    }

    cursorY -= cardH + gap;
  }

  drawDocumentFooters(doc, regular, pageWidth, margin);
  return await doc.save();
}
