'use client';

import { useRef, useState } from 'react';
import { Download, ExternalLink, Eye, Loader2, Printer, X } from 'lucide-react';
import type { InvoicePaperFormat } from '@/components/invoices/invoice-document';

export function InvoicePreviewTrigger({
  orderId,
  label = 'Preview & Print Invoice',
  compact = false,
}: {
  orderId: string;
  label?: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<InvoicePaperFormat>('a4');
  const [downloading, setDownloading] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const iframeSrc = `/owner/invoices/${orderId}/print?format=${format}&embed=1`;

  const handlePrintIsolated = async () => {
    const win = iframeRef.current?.contentWindow;
    if (!win || printing) return;
    setPrinting(true);
    setError(null);
    try {
      if (win.document.fonts?.ready) {
        await win.document.fonts.ready;
      }
      const images = Array.from(win.document.querySelectorAll('img'));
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
      win.focus();
      win.print();
    } catch {
      window.open(`/owner/invoices/${orderId}/print?format=${format}`, '_blank', 'noopener,noreferrer');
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
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          compact
            ? 'inline-flex items-center gap-1 text-xs font-semibold text-burgundy underline hover:text-burgundy-deep'
            : 'inline-flex min-h-[38px] items-center gap-1.5 rounded-control border border-burgundy/40 bg-white px-3.5 py-1.5 text-xs font-semibold text-burgundy hover:bg-cream'
        }
      >
        <Eye className="h-3.5 w-3.5" />
        <span>{label}</span>
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-2 backdrop-blur-xs sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Invoice Preview"
        >
          <div className="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-card border border-line bg-card shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-cream px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-sm font-semibold text-burgundy sm:text-base">
                  Invoice Preview
                </span>
                <select
                  aria-label="Select paper format"
                  value={format}
                  onChange={(e) => setFormat(e.target.value as InvoicePaperFormat)}
                  className="rounded-control border border-line bg-white px-2.5 py-1 text-xs font-semibold text-ink"
                >
                  <option value="a4">A4 Invoice</option>
                  <option value="a5">A5 Compact Invoice</option>
                  <option value="thermal">80mm Thermal Receipt</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={printing}
                  onClick={handlePrintIsolated}
                  className="inline-flex items-center gap-1.5 rounded-control bg-burgundy px-3 py-1.5 text-xs font-semibold text-cream hover:bg-burgundy-deep disabled:opacity-50"
                >
                  {printing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Printer className="h-3.5 w-3.5" />}
                  <span>Print Invoice</span>
                </button>
                <button
                  type="button"
                  disabled={downloading}
                  onClick={handleDownloadPdf}
                  className="inline-flex items-center gap-1.5 rounded-control border border-burgundy/40 bg-white px-3 py-1.5 text-xs font-semibold text-burgundy hover:bg-cream disabled:opacity-50"
                >
                  {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                  <span>{downloading ? 'Generating...' : 'Download PDF'}</span>
                </button>
                <a
                  href={`/owner/invoices/${orderId}/print?format=${format}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-control border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink hover:bg-cream"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Print View</span>
                </a>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close invoice preview"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-line bg-white text-ink hover:bg-burgundy hover:text-cream"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {error ? (
              <p className="border-b border-danger/20 bg-danger/10 px-4 py-2 text-xs font-medium text-danger">
                {error}
              </p>
            ) : null}

            <div className="flex-1 overflow-auto bg-neutral-200/70 p-3 sm:p-5">
              <iframe
                ref={iframeRef}
                key={iframeSrc}
                title="Isolated Invoice Document"
                src={iframeSrc}
                className="mx-auto h-full min-h-[600px] w-full rounded border border-line bg-white shadow-sm"
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
