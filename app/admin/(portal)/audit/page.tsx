import { PageHeader } from '@/components/owner/page-header';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ action?: string }> }) {
  const sp = await searchParams;
  const action = (sp.action ?? '').replace(/[^a-z0-9._-]/gi, '').slice(0, 60);
  const supabase = await createSupabaseServerClient();
  let q = supabase
    .from('audit_logs')
    .select('id, action, entity_type, actor_type, before_state, after_state, created_at, stores(name)')
    .order('created_at', { ascending: false })
    .limit(200);
  if (action) q = q.ilike('action', `%${action}%`);
  const { data: rows, error } = await q;

  return (
    <div className="grid min-w-0 gap-6">
      <PageHeader eyebrow="Security" title="Audit logs" description="Who changed what, and when. The 200 most recent entries are shown; filter by action text." />
      <form className="flex flex-col gap-2 sm:flex-row sm:items-end" action="/admin/audit">
        <label className="grid min-w-0 flex-1 gap-1 text-sm sm:flex-initial">
          <span className="text-ink">Action contains</span>
          <input name="action" defaultValue={action} className="w-full rounded-control border border-line bg-white px-3 py-2 sm:w-64" />
        </label>
        <button type="submit" className="rounded-control border border-line bg-card px-4 py-2 text-sm font-medium hover:bg-cream">Filter</button>
      </form>
      {error ? <p className="text-danger">Could not load audit logs.</p> : null}
      {rows && rows.length > 0 ? (
        <>
          <ul className="grid min-w-0 gap-3 md:hidden">
            {rows.map((r) => {
              const store = Array.isArray(r.stores) ? r.stores[0] : r.stores;
              return (
                <li key={r.id as string} className="grid min-w-0 gap-2 rounded-card border border-line bg-card p-4 text-xs shadow-xs">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <span className="break-all font-semibold text-ink">{r.action as string}</span>
                    <span className="shrink-0 text-[11px] text-ink-muted">{new Date(r.created_at as string).toLocaleString('en-IN')}</span>
                  </div>
                  <dl className="grid grid-cols-2 gap-2 border-t border-line pt-2">
                    <div className="min-w-0">
                      <dt className="text-ink-muted">Entity</dt>
                      <dd className="break-words font-medium text-ink">{r.entity_type as string}</dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-ink-muted">Actor</dt>
                      <dd className="break-words font-medium text-ink">{r.actor_type as string}</dd>
                    </div>
                    <div className="col-span-2 min-w-0">
                      <dt className="text-ink-muted">Store</dt>
                      <dd className="break-words font-medium text-ink">{(store as { name?: string } | null)?.name ?? '—'}</dd>
                    </div>
                  </dl>
                  <details className="border-t border-line pt-2">
                    <summary className="cursor-pointer font-medium text-burgundy">Change details</summary>
                    <pre className="mt-1.5 whitespace-pre-wrap break-all rounded bg-cream p-2 font-mono text-[11px] text-ink-muted">
                      {JSON.stringify({ before: r.before_state, after: r.after_state }, null, 2)}
                    </pre>
                  </details>
                </li>
              );
            })}
          </ul>

          <div className="hidden overflow-x-auto rounded-card border border-line bg-card md:block">
            <table className="min-w-full text-xs">
            <thead className="bg-cream text-left uppercase tracking-wide text-ink-muted">
              <tr><th className="px-3 py-2">When</th><th className="px-3 py-2">Action</th><th className="px-3 py-2">Entity</th><th className="px-3 py-2">Actor</th><th className="px-3 py-2">Store</th><th className="px-3 py-2">Change</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => {
                const store = Array.isArray(r.stores) ? r.stores[0] : r.stores;
                return (
                  <tr key={r.id as string} className="align-top">
                    <td className="px-3 py-2 text-ink-muted">{new Date(r.created_at as string).toLocaleString('en-IN')}</td>
                    <td className="px-3 py-2 font-medium text-ink">{r.action as string}</td>
                    <td className="px-3 py-2 text-ink-muted">{r.entity_type as string}</td>
                    <td className="px-3 py-2 text-ink-muted">{r.actor_type as string}</td>
                    <td className="px-3 py-2 text-ink-muted">{(store as { name?: string } | null)?.name ?? '—'}</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-ink-muted">{JSON.stringify({ before: r.before_state, after: r.after_state })}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </>
      ) : <p className="text-sm text-ink-muted">No audit entries match.</p>}
    </div>
  );
}
