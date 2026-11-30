'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Download, Loader2, Printer } from 'lucide-react';
import type { InvoicePaperFormat } from '@/components/invoices/invoice-document';

const FORMAT_PAGE_CSS: Record<InvoicePaperFormat, string> = {
  a4: '@page { size: A4 portrait; margin: 12mm; }',
  a5: '@page { size: A5 portrait; margin: 8mm; }',
  thermal: '@page { size: 80mm auto; margin: 3mm; }',
};

export function InvoiceActionBar({
  orderId,
  format,
  backHref,
}: {
  orderId: string;
  format: InvoicePaperFormat;
  backHref?: string;
}) {
  const router = useRouter();
  const [printing, setPrinting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFormatChange = (nextFormat: InvoicePaperFormat) => {
    const params = new URLSearchParams(window.location.search);
    params.set('format', nextFormat);
    router.replace(`?${params.toString()}`);
  };

  const handlePrint = async () => {
    if (printing) return;
    setPrinting(true);
    setError(null);
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      const images = Array.from(document.querySelectorAll('img'));
      await Promise.all(
        images.map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise<void>((resolve) => {
                img.addEventListener('load', () => resolve(), { once: true });
                img.addEventListener('error', () => resolve(), { once: true });
              }),
        ),
      );
      window.print();
    } finally {
      setPrinting(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (downloading) return;
    setDownloading(true);
    setError(null);
    try {
      const res = await fetch(`/owner/orders/${orderId}/invoice?format=${format}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as { error?: string }).error || 'Failed to generate invoice PDF.');
      }
      const blob = await res.blob();
      const cd = res.headers.get('Content-Disposition') ?? '';
      const match = cd.match(/filename="([^"]+)"/);
      const filename = match?.[1] ?? `invoice-${format}.pdf`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF download failed.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <style>{`@media print { ${FORMAT_PAGE_CSS[format]} body { background: #ffffff !important; } }`}</style>
      <div className="print:hidden sticky top-0 z-20 border-b border-line bg-cream/95 px-4 py-3 backdrop-blur-xs">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {backHref ? (
              <button
                type="button"
                onClick={() => router.push(backHref)}
                className="inline-flex items-center gap-1.5 rounded-control border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-cream"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            ) : null}
            <span className="text-xs font-semibold text-burgundy">Isolated Invoice Print &amp; PDF</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <span>Paper:</span>
              <select
                aria-label="Paper format"
                value={format}
                onChange={(e) => handleFormatChange(e.target.value as InvoicePaperFormat)}
                className="rounded-control border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink"
              >
                <option value="a4">A4 Invoice</option>
                <option value="a5">A5 Compact Invoice</option>
                <option value="thermal">80mm Thermal Receipt</option>
              </select>
            </label>

            <button
              type="button"
              disabled={printing}
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-control bg-burgundy px-3.5 py-1.5 text-xs font-semibold text-cream hover:bg-burgundy-deep disabled:opacity-50"
            >
              {printing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Printer className="h-3.5 w-3.5" />}
              <span>Print Invoice</span>
            </button>

            <button
              type="button"
              disabled={downloading}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 rounded-control border border-burgundy/40 bg-white px-3.5 py-1.5 text-xs font-semibold text-burgundy hover:bg-cream disabled:opacity-50"
            >
              {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
              <span>{downloading ? 'Generating PDF...' : 'Download PDF'}</span>
            </button>
          </div>
        </div>
        {error ? (
          <p className="mx-auto mt-2 max-w-5xl rounded bg-danger/10 px-3 py-1.5 text-xs font-medium text-danger">
            {error}
          </p>
        ) : null}
      </div>
    </>
  );
}
