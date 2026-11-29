import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { toPdfText } from '@/lib/invoices/invoice-pdf';

const BURGUNDY = rgb(106 / 255, 13 / 255, 42 / 255);
const CREAM = rgb(255 / 255, 244 / 255, 230 / 255);
const GOLD = rgb(212 / 255, 175 / 255, 55 / 255);
const INK = rgb(34 / 255, 22 / 255, 26 / 255);
const MUTED = rgb(110 / 255, 92 / 255, 98 / 255);
const LINE = rgb(225 / 255, 212 / 255, 200 / 255);

export interface PdfTableColumn {
  header: string;
  widthRatio: number;
  align?: 'left' | 'right';
}

export interface TabularPdfInput {
  storeName: string;
  title: string;
  subtitle?: string;
  generatedAt: string;
  columns: PdfTableColumn[];
  rows: string[][];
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

export async function renderTabularPdf(input: TabularPdfInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  // A4 Landscape for spacious tabular exports
  const pageWidth = 841.89;
  const pageHeight = 595.28;
  const margin = 36;
  const contentWidth = pageWidth - margin * 2;
  const totalRatio = input.columns.reduce((sum, c) => sum + c.widthRatio, 0) || 1;
  const colWidths = input.columns.map((c) => (c.widthRatio / totalRatio) * contentWidth);

  let pageNumber = 0;

  const addHeader = (page: PDFPage, isFirst: boolean) => {
    pageNumber += 1;
    // Top Burgundy Banner
    const bannerH = isFirst ? 62 : 38;
    page.drawRectangle({
      x: 0,
      y: pageHeight - bannerH,
      width: pageWidth,
      height: bannerH,
      color: BURGUNDY,
    });
    page.drawRectangle({
      x: 0,
      y: pageHeight - bannerH - 2,
      width: pageWidth,
      height: 2,
      color: GOLD,
    });

    page.drawText(toPdfText(input.storeName), {
      x: margin,
      y: pageHeight - 24,
      size: 13,
      font: bold,
      color: CREAM,
    });

    if (isFirst) {
      page.drawText(toPdfText(input.title), {
        x: margin,
        y: pageHeight - 44,
        size: 10,
        font: regular,
        color: GOLD,
      });
      const metaText = toPdfText(
        `${input.subtitle ? `${input.subtitle}  |  ` : ''}Generated: ${input.generatedAt}`,
      );
      const metaW = regular.widthOfTextAtSize(metaText, 8.5);
      page.drawText(metaText, {
        x: Math.max(margin, pageWidth - margin - metaW),
        y: pageHeight - 24,
        size: 8.5,
        font: regular,
        color: CREAM,
      });
    } else {
      const cont = toPdfText(`${input.title} (continued)`);
      const contW = regular.widthOfTextAtSize(cont, 9);
      page.drawText(cont, {
        x: Math.max(margin, pageWidth - margin - contW),
        y: pageHeight - 24,
        size: 9,
        font: regular,
        color: GOLD,
      });
    }

    // Footer
    const footer = toPdfText(`ZENTRO BuildMart  |  ${input.storeName}  |  Page ${pageNumber}`);
    page.drawText(footer, {
      x: margin,
      y: 18,
      size: 8,
      font: regular,
      color: MUTED,
    });

    const tableTop = pageHeight - bannerH - 18;
    // Table Header Row
    page.drawRectangle({
      x: margin,
      y: tableTop - 22,
      width: contentWidth,
      height: 22,
      color: CREAM,
      borderColor: LINE,
      borderWidth: 0.75,
    });

    let x = margin;
    input.columns.forEach((col, i) => {
      const w = colWidths[i]!;
      const label = truncateToFit(col.header, bold, 8.5, w - 10);
      const textW = bold.widthOfTextAtSize(label, 8.5);
      const tx = col.align === 'right' ? x + w - 6 - textW : x + 6;
      page.drawText(label, {
        x: tx,
        y: tableTop - 15,
        size: 8.5,
        font: bold,
        color: BURGUNDY,
      });
      x += w;
    });

    return tableTop - 22;
  };

  let page = doc.addPage([pageWidth, pageHeight]);
  let cursorY = addHeader(page, true);
  const rowHeight = 20;
  const minY = 36;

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
        cursorY = addHeader(page, false);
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
        const cellText = truncateToFit(row[cIdx] ?? '', regular, 8.5, w - 10);
        const textW = regular.widthOfTextAtSize(cellText, 8.5);
        const tx = col.align === 'right' ? x + w - 6 - textW : x + 6;
        page.drawText(cellText, {
          x: tx,
          y: cursorY - 14,
          size: 8.5,
          font: regular,
          color: INK,
        });
        x += w;
      });

      cursorY -= rowHeight;
    });
  }

  return await doc.save();
}
