'use client';

import { useState } from 'react';
import { Eye, FileDown, Loader2, X } from 'lucide-react';

export type PdfExportModule =
  | 'products'
  | 'orders'
  | 'invoices'
  | 'inventory'
  | 'customers'
  | 'suppliers'
  | 'payments'
  | 'usage'
  | 'reports';

interface PdfExportTriggerProps {
  module: PdfExportModule;
  label?: string;
  filterQs?: string;
  className?: string;
}

export function PdfExportTrigger({
  module,
  label = 'Export PDF',
  filterQs,
  className = 'inline-flex items-center gap-1.5 rounded-control border border-burgundy/30 bg-burgundy/5 px-4 py-2 text-sm font-semibold text-burgundy hover:bg-burgundy/10 transition-colors',
}: PdfExportTriggerProps) {
  const [open, setOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isProductBased = module === 'products' || module === 'inventory';

  // Configuration options
  const [scope, setScope] = useState<'filtered' | 'all'>('filtered');
  const [includeImages, setIncludeImages] = useState(true);
  const [includeSku, setIncludeSku] = useState(true);
  const [includeCategory, setIncludeCategory] = useState(true);
  const [includeBrand, setIncludeBrand] = useState(true);
  const [includeSellingPrice, setIncludeSellingPrice] = useState(true);
  const [includePurchasePrice, setIncludePurchasePrice] = useState(false);
  const [includeStock, setIncludeStock] = useState(true);
  const [includeDescription, setIncludeDescription] = useState(false);
  const [includeVariants, setIncludeVariants] = useState(true);
  const [includeContact, setIncludeContact] = useState(true);
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>(
    module === 'products' ? 'portrait' : 'landscape',
  );

  const buildUrl = (mode: 'preview' | 'download') => {
    const qs = new URLSearchParams(filterQs || '');
    qs.set('module', module);
    qs.set('scope', scope);
    qs.set('mode', mode);
    qs.set('orientation', orientation);
    qs.set('includeContact', includeContact ? '1' : '0');
    if (isProductBased) {
      qs.set('includeImages', includeImages ? '1' : '0');
      qs.set('includeSku', includeSku ? '1' : '0');
      qs.set('includeCategory', includeCategory ? '1' : '0');
      qs.set('includeBrand', includeBrand ? '1' : '0');
      qs.set('includeSellingPrice', includeSellingPrice ? '1' : '0');
      qs.set('includePurchasePrice', includePurchasePrice ? '1' : '0');
      qs.set('includeStock', includeStock ? '1' : '0');
      qs.set('includeDescription', includeDescription ? '1' : '0');
      qs.set('includeVariants', includeVariants ? '1' : '0');
    }
    return `/owner/exports/pdf?${qs.toString()}`;
  };

  const handleDownload = async () => {
    setDownloading(true);
    setError(null);
    try {
      const res = await fetch(buildUrl('download'));
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as { error?: string }).error || 'Could not generate PDF.');
      }
      const blob = await res.blob();
      const cd = res.headers.get('Content-Disposition') || '';
      const match = cd.match(/filename="([^"]+)"/);
      const filename = match?.[1] || `${module}_export.pdf`;

      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF generation failed.');
    } finally {
      setDownloading(false);
    }
  };

  const dialogTitle =
    module === 'products'
      ? 'Generate Product Catalogue PDF'
      : module === 'inventory'
        ? 'Generate Inventory Report PDF'
        : `Generate ${module.charAt(0).toUpperCase() + module.slice(1)} PDF`;

  return (
    <>
      <button type="button" onClick={() => { setError(null); setOpen(true); }} className={className}>
        <FileDown className="h-4 w-4" aria-hidden="true" />
        <span>{label}</span>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`pdf-dialog-title-${module}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-card border border-line bg-card p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
              <div>
                <h2 id={`pdf-dialog-title-${module}`} className="font-display text-xl text-burgundy">
                  {dialogTitle}
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Includes your store logo, store branding, and automatic A4 pagination.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={downloading}
                aria-label="Close"
                className="rounded-control p-1 text-ink-muted hover:bg-cream"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid gap-4 text-sm">
              {module === 'products' ? (
                <div className="grid gap-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Export Scope</span>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex cursor-pointer items-center gap-2 rounded-control border border-line bg-white px-3 py-2 text-xs font-medium">
                      <input type="radio" name="scope" checked={scope === 'filtered'} onChange={() => setScope('filtered')} className="accent-burgundy" />
                      <span>Filtered Products</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 rounded-control border border-line bg-white px-3 py-2 text-xs font-medium">
                      <input type="radio" name="scope" checked={scope === 'all'} onChange={() => setScope('all')} className="accent-burgundy" />
                      <span>All Products</span>
                    </label>
                  </div>
                </div>
              ) : null}

              {isProductBased ? (
                <div className="rounded-control border border-gold/50 bg-cream/60 p-3.5">
                  <label className="flex cursor-pointer items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={includeImages}
                      onChange={(e) => setIncludeImages(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-burgundy"
                    />
                    <div className="grid gap-0.5">
                      <span className="text-sm font-semibold text-burgundy">Include Product Images</span>
                      <span className="text-xs text-ink-muted">
                        Enable this option to generate a visual product catalogue containing actual product images. Disable it to generate a compact product list without images.
                      </span>
                    </div>
                  </label>
                </div>
              ) : null}

              {isProductBased ? (
                <div className="grid gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Content Options</span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={includeSku} onChange={(e) => setIncludeSku(e.target.checked)} className="accent-burgundy" />
                      <span>Include SKU</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={includeCategory} onChange={(e) => setIncludeCategory(e.target.checked)} className="accent-burgundy" />
                      <span>Include Category</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={includeBrand} onChange={(e) => setIncludeBrand(e.target.checked)} className="accent-burgundy" />
                      <span>Include Brand</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={includeSellingPrice} onChange={(e) => setIncludeSellingPrice(e.target.checked)} className="accent-burgundy" />
                      <span>Include Selling Price</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={includeStock} onChange={(e) => setIncludeStock(e.target.checked)} className="accent-burgundy" />
                      <span>Include Stock Quantity</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={includeVariants} onChange={(e) => setIncludeVariants(e.target.checked)} className="accent-burgundy" />
                      <span>Include Variants</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={includeDescription} onChange={(e) => setIncludeDescription(e.target.checked)} className="accent-burgundy" />
                      <span>Include Description</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={includePurchasePrice} onChange={(e) => setIncludePurchasePrice(e.target.checked)} className="accent-burgundy" />
                      <span>Include Purchase Price (Internal)</span>
                    </label>
                  </div>
                </div>
              ) : null}

              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={includeContact} onChange={(e) => setIncludeContact(e.target.checked)} className="accent-burgundy" />
                <span>Include Store Contact Details in Header</span>
              </label>

              <div className="grid gap-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Document Layout</span>
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex cursor-pointer items-center gap-2 rounded-control border border-line bg-white px-3 py-2 text-xs font-medium">
                    <input type="radio" name="orientation" checked={orientation === 'portrait'} onChange={() => setOrientation('portrait')} className="accent-burgundy" />
                    <span>A4 Portrait</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 rounded-control border border-line bg-white px-3 py-2 text-xs font-medium">
                    <input type="radio" name="orientation" checked={orientation === 'landscape'} onChange={() => setOrientation('landscape')} className="accent-burgundy" />
                    <span>A4 Landscape</span>
                  </label>
                </div>
              </div>

              {error ? (
                <p role="alert" className="rounded-control border border-danger/30 bg-danger/10 px-3 py-2 text-xs font-medium text-danger">
                  {error}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  disabled={downloading}
                  className="min-h-[40px] rounded-control border border-line bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-cream"
                >
                  Cancel
                </button>
                <a
                  href={buildUrl('preview')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-control border border-burgundy/40 bg-white px-4 py-2 text-xs font-semibold text-burgundy hover:bg-cream"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Preview PDF</span>
                </a>
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={downloading}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-control bg-burgundy px-4 py-2 text-xs font-semibold text-cream hover:bg-burgundy-deep disabled:opacity-60"
                >
                  {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileDown className="h-3.5 w-3.5" />}
                  <span>{downloading ? 'Generating PDF...' : 'Generate & Download PDF'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
