import Link from 'next/link';
import { PageHeader } from '@/components/owner/page-header';
import { StatusBadge } from '@/components/ui/status-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { buttonClass } from '@/components/ui/button';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { STORE_STATUSES } from '@/lib/validation/admin';

export const dynamic = 'force-dynamic';

export default async function StoresPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const status = sp.status && (STORE_STATUSES as readonly string[]).includes(sp.status) ? sp.status : '';
  const supabase = await createSupabaseServerClient();
  let q = supabase.from('stores').select('id, name, slug, status, city, state, created_at').order('created_at', { ascending: false }).limit(200);
  if (status) q = q.eq('status', status);
  const { data: stores, error } = await q;

  return (
    <div className="grid min-w-0 gap-6">
      <PageHeader
        eyebrow="Stores"
        title="Stores"
        description="Every showroom on the platform. Create stores, edit their details, and activate or suspend them."
        actions={<Link href="/admin/stores/new" className={buttonClass('primary')}>New store</Link>}
      />
      <nav className="flex flex-wrap gap-2 text-sm" aria-label="Filter by status">
        <Link href="/admin/stores" className={`rounded-full px-3 py-1.5 text-xs font-medium ${!status ? 'bg-burgundy text-cream' : 'border border-line bg-card text-ink'}`}>All</Link>
        {STORE_STATUSES.map((s) => (
          <Link key={s} href={`/admin/stores?status=${s}`} className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize ${status === s ? 'bg-burgundy text-cream' : 'border border-line bg-card text-ink'}`}>{s}</Link>
        ))}
      </nav>
      {error ? <p className="text-danger">Could not load stores.</p> : null}
      {!error && (!stores || stores.length === 0) ? (
        <EmptyState title="No stores yet" body="Create the first showroom to start onboarding." action={<Link href="/admin/stores/new" className={buttonClass('primary')}>Create a store</Link>} />
      ) : null}
      {stores && stores.length > 0 ? (
        <>
          <ul className="grid min-w-0 gap-3 md:hidden">
            {stores.map((s) => (
              <li key={s.id as string} className="grid min-w-0 gap-3 rounded-card border border-line bg-card p-4 text-sm shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="break-words font-semibold text-ink">{s.name as string}</p>
                    <p className="break-all text-xs text-ink-muted">/store/{s.slug as string}</p>
                  </div>
                  <div className="shrink-0">
                    <StatusBadge status={(s.status as string).toUpperCase()} />
                  </div>
                </div>
                <dl className="grid grid-cols-2 gap-2 border-t border-line pt-2.5 text-xs">
                  <div className="min-w-0">
                    <dt className="text-ink-muted">Location</dt>
                    <dd className="break-words font-medium text-ink">{[s.city, s.state].filter(Boolean).join(', ') || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">Created</dt>
                    <dd className="font-medium text-ink">{new Date(s.created_at as string).toLocaleDateString('en-IN')}</dd>
                  </div>
                </dl>
                <div className="flex justify-end border-t border-line pt-2.5">
                  <Link href={`/admin/stores/${s.id as string}`} className={`${buttonClass('secondary')} w-full justify-center text-xs`}>
                    Manage
                  </Link>
                </div>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto rounded-card border border-line bg-card md:block">
            <table className="min-w-full text-sm">
              <thead className="bg-cream text-left text-xs uppercase tracking-wide text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Store</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3"><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {stores.map((s) => (
                  <tr key={s.id as string}>
                    <td className="px-4 py-3 font-medium text-ink">{s.name as string}<div className="text-xs text-ink-muted">/store/{s.slug as string}</div></td>
                    <td className="px-4 py-3 text-ink-muted">{[s.city, s.state].filter(Boolean).join(', ') || '—'}</td>
                    <td className="px-4 py-3"><StatusBadge status={(s.status as string).toUpperCase()} /></td>
                    <td className="px-4 py-3 text-ink-muted">{new Date(s.created_at as string).toLocaleDateString('en-IN')}</td>
                    <td className="px-4 py-3 text-right"><Link href={`/admin/stores/${s.id as string}`} className="text-burgundy underline">Manage</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  );
}
