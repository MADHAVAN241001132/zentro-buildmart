import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { requireOwnerPermission } from '@/lib/services/owner';
import { listImportBatches } from '@/lib/services/product-import';
import { listFilterOptions } from '@/lib/services/catalogue-export';
import { previewImportAction } from './actions';
import { CatalogueExportForm } from '@/components/owner/catalogue-export-form';

export const dynamic = 'force-dynamic';

export default async function ProductImportPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const owner = await requireOwnerPermission('product_management');
  const { error } = await searchParams;
  const [batches, filters] = await Promise.all([listImportBatches(owner.storeId), listFilterOptions(owner.storeId)]);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-semibold">Import and export products</h1>
        <p className="text-sm text-ink/70">
          Upload a CSV or Excel file to add or update products, variants and prices. Every upload is previewed first.
          Nothing changes until you confirm.
        </p>
      </header>

      {error ? (
        <p role="alert" className="rounded-md border border-danger bg-danger/10 p-3 text-sm text-danger">{error}</p>
      ) : null}

      <section className="space-y-3 rounded-card border border-line bg-card p-4">
        <h2 className="font-semibold">Templates</h2>
        <p className="text-sm text-ink/70">
          Each template has sample rows and an Instructions sheet. Replace the samples before you upload.
        </p>
        <ul className="flex flex-wrap gap-3 text-sm">
          <li><a download className="underline" href="/owner/products/import/template?kind=catalogue&format=xlsx">Product and variant template (Excel)</a></li>
          <li><a download className="underline" href="/owner/products/import/template?kind=catalogue&format=csv">Product and variant template (CSV)</a></li>
          <li><a download className="underline" href="/owner/products/import/template?kind=prices&format=xlsx">Price update template (Excel)</a></li>
          <li><a download className="underline" href="/owner/products/import/template?kind=prices&format=csv">Price update template (CSV)</a></li>
        </ul>
      </section>

      <section className="space-y-3 rounded-card border border-line bg-card p-4">
        <h2 className="font-semibold">Upload a file</h2>
        <form action={previewImportAction} encType="multipart/form-data" className="grid gap-4 md:grid-cols-2">
          <label className="space-y-1 md:col-span-2">
            <span className="text-sm font-medium">File (CSV or Excel, up to 2 MB, 1,000 rows)</span>
            <input name="file" type="file" required accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="block w-full text-sm" />
          </label>
          <label className="space-y-1">
            <span className="text-sm font-medium">What the file contains</span>
            <select name="kind" defaultValue="catalogue" className="block w-full rounded-md border px-3 py-2 text-sm">
              <option value="catalogue">Products and variants (new or changed)</option>
              <option value="prices">Price updates for existing variants</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-sm font-medium">When a SKU already exists</span>
            <select name="mode" defaultValue="skip" className="block w-full rounded-md border px-3 py-2 text-sm">
              <option value="skip">Skip the row and report it</option>
              <option value="update">Update the existing product or variant</option>
            </select>
          </label>
          <div className="md:col-span-2">
            <Button type="submit">Preview import</Button>
          </div>
        </form>
      </section>

      <section className="space-y-3 rounded-card border border-line bg-card p-4">
        <h2 className="font-semibold">Export</h2>
        <CatalogueExportForm categories={filters.categories} brands={filters.brands} />
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">Import history</h2>
        {batches.length === 0 ? (
          <p className="text-sm text-ink/70">No imports yet.</p>
        ) : (
          <>
            {/* Mobile cards */}
            <ul className="grid gap-3 md:hidden">
              {batches.map((b) => (
                <li key={b.id} className="grid gap-2 rounded-card border border-line bg-card p-4 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <Link className="min-w-0 break-all font-semibold text-burgundy underline" href={`/owner/products/import/${b.id}`}>
                      {b.file_name}
                    </Link>
                    <span className="shrink-0 rounded-full bg-cream px-2 py-0.5 text-[11px] font-semibold text-ink">
                      {b.status === 'applied' ? 'Applied' : 'Preview'}
                    </span>
                  </div>
                  <p className="text-xs text-ink-muted">
                    {new Date(b.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} · {b.kind === 'prices' ? 'Price update' : 'Products and variants'}
                  </p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span>Total: <strong>{b.total_rows}</strong></span>
                    <span className="text-emerald-700">Ready: <strong>{b.ready_rows}</strong></span>
                    <span className="text-danger">Errors: <strong>{b.error_rows}</strong></span>
                    <span className="text-ink-muted">Skipped: <strong>{b.skipped_rows}</strong></span>
                  </div>
                </li>
              ))}
            </ul>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto rounded-card border border-line bg-card md:block">
              <table className="w-full text-sm">
                <thead className="bg-cream/60 text-left text-ink/70">
                  <tr>
                    <th className="px-4 py-2.5">When</th>
                    <th className="px-4 py-2.5">File</th>
                    <th className="px-4 py-2.5">Type</th>
                    <th className="px-4 py-2.5">Rows</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {batches.map((b) => (
                    <tr key={b.id} className="border-t border-line">
                      <td className="px-4 py-2.5">{new Date(b.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</td>
                      <td className="px-4 py-2.5"><Link className="underline" href={`/owner/products/import/${b.id}`}>{b.file_name}</Link></td>
                      <td className="px-4 py-2.5">{b.kind === 'prices' ? 'Price update' : 'Products and variants'}</td>
                      <td className="px-4 py-2.5">{b.total_rows} ({b.ready_rows} ready, {b.error_rows} errors, {b.skipped_rows} skipped)</td>
                      <td className="px-4 py-2.5">{b.status === 'applied' ? 'Applied' : 'Preview, not applied'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
