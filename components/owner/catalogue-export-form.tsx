'use client';

import { useState } from 'react';
import { Download, Eye, FileText, Loader2, Printer, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function CatalogueExportForm({
  categories,
  brands,
}: {
  categories: { slug: string; name: string }[];
  brands: { slug: string; name: string }[];
}) {
  const [kind, setKind] = useState<'catalogue' | 'variants' | 'inventory' | 'prices' | 'low-stock'>('catalogue');
  const [category, setCategory] = useState('');
  const [brand, setBrand] = useState('');
  const [format, setFormat] = useState<'xlsx' | 'csv' | 'pdf'>('xlsx');
  const [scope, setScope] = useState<'filtered' | 'all'>('filtered');
  const [includeImages, setIncludeImages] = useState(true);
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const buildPdfUrl = (mode: 'preview' | 'download') => {
    const params = new URLSearchParams();
    params.set('module', kind);
    params.set('scope', scope);
    params.set('includeImages', includeImages ? '1' : '0');
    params.set('orientation', orientation);
    params.set('mode', mode);
    if (scope === 'filtered') {
      if (category) params.set('category', category);
      if (brand) params.set('brand', brand);
    }
    return `/owner/exports/pdf?${params.toString()}`;
  };

  const handleDownloadPdf = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(buildPdfUrl('download'));
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as { error?: string }).error || `Export failed (${res.status})`);
      }
      const blob = await res.blob();
      const cd = res.headers.get('content-disposition') ?? '';
      const match = cd.match(/filename="([^"]+)"/);
      const filename = match?.[1] ?? `zentro_${kind}_${new Date().toISOString().slice(0, 10)}.pdf`;
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate PDF.');
    } finally {
      setBusy(false);
    }
  };

  const handlePreviewPdf = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(buildPdfUrl('preview'));
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as { error?: string }).error || `Preview failed (${res.status})`);
      }
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return objectUrl;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to preview PDF.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <form method="get" action="/owner/products/catalogue-export" className="grid gap-4 md:grid-cols-4">
        <label className="space-y-1">
          <span className="text-sm font-medium">Export</span>
          <select
            name="kind"
            value={kind}
            onChange={(e) => setKind(e.target.value as typeof kind)}
            className="block w-full rounded-md border border-line bg-card px-3 py-2 text-sm"
          >
            <option value="catalogue">Complete catalogue (re-importable)</option>
            <option value="variants">Variants</option>
            <option value="inventory">Inventory</option>
            <option value="prices">Price list</option>
            <option value="low-stock">Low stock</option>
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-sm font-medium">Category</span>
          <select
            name="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="block w-full rounded-md border border-line bg-card px-3 py-2 text-sm"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-sm font-medium">Brand</span>
          <select
            name="brand"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            className="block w-full rounded-md border border-line bg-card px-3 py-2 text-sm"
          >
            <option value="">All brands</option>
            {brands.map((b) => (
              <option key={b.slug} value={b.slug}>{b.name}</option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-sm font-medium">Format</span>
          <select
            name="format"
            value={format}
            onChange={(e) => setFormat(e.target.value as typeof format)}
            className="block w-full rounded-md border border-line bg-card px-3 py-2 text-sm"
          >
            <option value="xlsx">Excel (.xlsx)</option>
            <option value="csv">CSV (.csv)</option>
            <option value="pdf">PDF Document (.pdf)</option>
          </select>
        </label>

        {format === 'pdf' ? (
          <div className="grid gap-4 rounded-control border border-line bg-cream/60 p-4 md:col-span-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-burgundy">Export Scope</span>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as 'filtered' | 'all')}
                className="block w-full rounded-md border border-line bg-card px-3 py-2 text-sm"
              >
                <option value="filtered">Apply selected category &amp; brand filters</option>
                <option value="all">All store records</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-burgundy">Document Layout</span>
              <select
                value={orientation}
                onChange={(e) => setOrientation(e.target.value as 'landscape' | 'portrait')}
                className="block w-full rounded-md border border-line bg-card px-3 py-2 text-sm"
              >
                <option value="landscape">A4 Landscape</option>
                <option value="portrait">A4 Portrait</option>
              </select>
            </div>

            <div className="flex flex-col justify-center space-y-1.5">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-ink">
                <input
                  type="checkbox"
                  checked={includeImages}
                  onChange={(e) => setIncludeImages(e.target.checked)}
                  className="h-4 w-4 rounded border-line accent-burgundy"
                />
                <span>Include Product Images</span>
              </label>
              <p className="text-[11px] text-ink-muted">
                PDF documents are formatted for viewing, printing, and sharing (use Excel/CSV for re-import).
              </p>
            </div>

            {error ? (
              <p role="alert" className="rounded border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger md:col-span-3">
                {error}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-2 md:col-span-3">
              <button
                type="button"
                disabled={busy}
                onClick={handlePreviewPdf}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-control border border-burgundy bg-card px-4 py-2 text-xs font-semibold text-burgundy hover:bg-burgundy/5 disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />}
                <span>Preview PDF</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleDownloadPdf}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-control bg-burgundy px-4 py-2 text-xs font-semibold text-cream hover:brightness-110 disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                <span>{busy ? 'Generating PDF...' : 'Generate & Download PDF'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="md:col-span-4">
            <Button type="submit" variant="secondary">Download export</Button>
            <p className="mt-2 text-xs text-ink/70">Exports are limited to 10,000 variant rows. Filter larger catalogues by category or brand.</p>
          </div>
        )}
      </form>

      {previewUrl ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-xs" role="dialog" aria-modal="true" aria-label="PDF Export Preview">
          <div className="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-card border border-line bg-card shadow-2xl">
            <div className="flex items-center justify-between border-b border-line bg-cream px-4 py-3">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-burgundy" />
                <p className="font-display text-base text-burgundy">PDF Export Preview ({kind})</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const win = window.open(previewUrl, '_blank');
                    win?.print();
                  }}
                  className="inline-flex items-center gap-1 rounded-control border border-line bg-card px-3 py-1.5 text-xs font-semibold text-ink hover:border-burgundy"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="inline-flex items-center gap-1 rounded-control bg-burgundy px-3 py-1.5 text-xs font-semibold text-cream"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(previewUrl);
                    setPreviewUrl(null);
                  }}
                  aria-label="Close PDF preview"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-line bg-card text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <iframe title="PDF Preview" src={previewUrl} className="h-full w-full flex-1 border-0 bg-neutral-100" />
          </div>
        </div>
      ) : null}
    </div>
  );
}
