import Link from 'next/link';
import { PageHeader } from '@/components/owner/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { requireOwnerPermission } from '@/lib/services/owner';
import { isFeatureEnabled } from '@/lib/services/entitlements';
import { PdfExportTrigger } from '@/components/owner/pdf-export-trigger';
import { EntityAvatar } from '@/components/ui/entity-avatar';
import { getEntityAvatarsMap } from '@/lib/services/entity-avatars';
import { formatINR } from '@/lib/money';
import { createSupplierAction } from './actions';
import { SupplierForm } from './supplier-form';

export const dynamic = 'force-dynamic';

export default async function SuppliersPage() {
  const owner = await requireOwnerPermission('supplier_management');
  const supabase = await createSupabaseServerClient();
  const [{ data: suppliers }, { data: invoices }, { data: payments }, hasPdf, hasReports, avatarsMap] = await Promise.all([
    supabase.from('suppliers').select('id, name, phone, gstin, payment_terms_days, is_active').order('name'),
    supabase.from('supplier_invoices').select('supplier_id, amount_paise'),
    supabase.from('supplier_payments').select('supplier_id, amount_paise'),
    isFeatureEnabled(owner.storeId, 'pdf_exports'),
    isFeatureEnabled(owner.storeId, 'reports'),
    getEntityAvatarsMap(owner.storeId),
  ]);
  const canPdfExport = hasPdf || hasReports;
  const owed = new Map<string, number>();
  for (const i of invoices ?? []) owed.set(i.supplier_id as string, (owed.get(i.supplier_id as string) ?? 0) + Number(i.amount_paise));
  for (const p of payments ?? []) owed.set(p.supplier_id as string, (owed.get(p.supplier_id as string) ?? 0) - Number(p.amount_paise));

  return (
    <div className="grid gap-8">
      <PageHeader
        eyebrow="Purchasing"
        title="Suppliers"
        description="Supplier details, GST numbers, purchase history and what is still owed to each supplier."
        actions={canPdfExport ? <PdfExportTrigger module="suppliers" label="Export PDF" /> : undefined}
      />
      <section className="grid gap-3">
        <h2 className="font-display text-2xl text-burgundy">Add a supplier</h2>
        <SupplierForm action={createSupplierAction} defaults={{}} submitLabel="Add supplier" />
      </section>
      <section className="grid gap-3">
        <h2 className="font-display text-2xl text-burgundy">Suppliers</h2>
        {!suppliers || suppliers.length === 0 ? <EmptyState title="No suppliers yet" body="Add a supplier above to start raising purchase orders." /> : (
          <>
            <ul className="grid gap-3 md:hidden">
              {suppliers.map((s) => (
                <li key={s.id as string} className="grid gap-3 rounded-card border border-line bg-card p-4 text-sm shadow-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <EntityAvatar name={s.name as string} imageUrl={avatarsMap[`supplier:${s.id as string}`]} size="sm" />
                      <div className="min-w-0">
                        <p className="font-semibold text-ink [overflow-wrap:anywhere]">
                          {s.name as string}{s.is_active ? '' : <span className="ml-1.5 text-xs font-normal text-ink-muted">(inactive)</span>}
                        </p>
                        <p className="text-xs text-ink-muted">{(s.gstin as string | null) ?? 'No GSTIN'}</p>
                      </div>
                    </div>
                    <Link href={`/owner/suppliers/${s.id as string}`} className="shrink-0 text-xs font-semibold text-burgundy underline">Open</Link>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 border-t border-line pt-2.5 text-xs">
                    <div><dt className="text-ink-muted">Payment terms</dt><dd className="font-medium">{s.payment_terms_days as number} days</dd></div>
                    <div><dt className="text-ink-muted">Outstanding</dt><dd className="font-semibold tabular-nums text-burgundy">{formatINR(owed.get(s.id as string) ?? 0)}</dd></div>
                  </dl>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto rounded-card border border-line bg-card md:block">
              <table className="min-w-full text-sm">
                <thead className="bg-cream text-left text-xs uppercase tracking-wide text-ink-muted">
                  <tr><th className="px-4 py-3">Supplier</th><th className="px-4 py-3">GSTIN</th><th className="px-4 py-3">Terms</th><th className="px-4 py-3">Outstanding</th><th className="px-4 py-3"><span className="sr-only">Open</span></th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {suppliers.map((s) => (
                    <tr key={s.id as string}>
                      <td className="px-4 py-3 font-medium text-ink">
                        <div className="flex items-center gap-2.5">
                          <EntityAvatar name={s.name as string} imageUrl={avatarsMap[`supplier:${s.id as string}`]} size="sm" />
                          <span>{s.name as string}{s.is_active ? '' : <span className="ml-2 text-xs text-ink-muted">(inactive)</span>}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-ink-muted">{(s.gstin as string | null) ?? '—'}</td>
                      <td className="px-4 py-3 text-ink-muted">{s.payment_terms_days as number} days</td>
                      <td className="px-4 py-3 font-medium text-ink">{formatINR(owed.get(s.id as string) ?? 0)}</td>
                      <td className="px-4 py-3 text-right"><Link href={`/owner/suppliers/${s.id as string}`} className="text-burgundy underline">Open</Link></td>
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
