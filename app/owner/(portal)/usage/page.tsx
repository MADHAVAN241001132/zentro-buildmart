import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Gauge, Layers, PackagePlus, ShieldCheck } from 'lucide-react';
import { PageHeader } from '@/components/owner/page-header';
import { PdfExportTrigger } from '@/components/owner/pdf-export-trigger';
import { CapacityRequestForm } from '@/components/owner/capacity-request-form';
import { requireOwner } from '@/lib/services/owner';
import { getStoreEntitlementSnapshot, listCapacityRequests, type ResourceUsageMetric } from '@/lib/services/addons-and-limits';
import { formatINR } from '@/lib/money';
import { formatISTDate } from '@/lib/format-ist';

export const dynamic = 'force-dynamic';

function barColor(level: ResourceUsageMetric['level']): string {
  switch (level) {
    case 'over_limit':
    case 'reached':
      return 'bg-danger';
    case 'high':
      return 'bg-warning';
    case 'approaching':
      return 'bg-gold';
    default:
      return 'bg-burgundy';
  }
}

function badgeClass(level: ResourceUsageMetric['level']): string {
  switch (level) {
    case 'over_limit':
    case 'reached':
      return 'bg-danger/10 text-danger';
    case 'high':
      return 'bg-warning/10 text-warning';
    case 'approaching':
      return 'bg-gold/20 text-burgundy-deep';
    case 'unlimited':
      return 'bg-success/10 text-success';
    case 'unavailable':
      return 'bg-line/60 text-ink-muted';
    default:
      return 'bg-cream text-burgundy';
  }
}

function ResourceCard({ m }: { m: ResourceUsageMetric }) {
  const showBar = !m.unlimited && m.effectiveLimit !== null && m.effectiveLimit > 0;
  const widthPct = showBar ? Math.min(100, Math.max(2, m.percent)) : 0;

  return (
    <article className="grid gap-3 rounded-card border border-line bg-card p-4 shadow-rest">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-semibold text-ink">{m.definition.label}</h3>
          <p className="text-xs text-ink-muted">
            {m.definition.measurable ? (m.definition.resetsMonthly ? `Resets ${m.resetDate ?? 'monthly'}` : 'Cumulative resource') : m.definition.providerNote}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass(m.level)}`}>
          {m.statusLabel}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-control bg-cream/50 p-2.5 text-xs">
        <div>
          <span className="text-ink-muted">Base limit: </span>
          <strong className="text-ink">{m.unlimited ? 'Unlimited' : m.baseLimit ?? '—'}</strong>
        </div>
        <div>
          <span className="text-ink-muted">Add-on: </span>
          <strong className="text-burgundy">{m.additionalCapacity > 0 ? `+${m.additionalCapacity}` : '0'}</strong>
        </div>
        <div>
          <span className="text-ink-muted">Effective: </span>
          <strong className="text-ink">{m.unlimited ? 'Unlimited' : m.effectiveLimit ?? '—'}</strong>
        </div>
        <div>
          <span className="text-ink-muted">Remaining: </span>
          <strong className="text-ink">{m.unlimited ? 'Unlimited' : m.remaining ?? '—'}</strong>
        </div>
      </div>

      {showBar ? (
        <div className="grid gap-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-ink">
              {m.used} / {m.effectiveLimit} {m.definition.unit}
            </span>
            <span className="font-semibold text-ink-muted">{m.percent}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-cream">
            <div className={`h-full rounded-full transition-all ${barColor(m.level)}`} style={{ width: `${widthPct}%` }} />
          </div>
        </div>
      ) : (
        <div className="text-xs text-ink-muted">
          Current usage: <strong className="text-ink">{m.used} {m.definition.unit}</strong>
          {m.unlimited ? ' · Unlimited plan allowance' : null}
        </div>
      )}
    </article>
  );
}

export default async function OwnerUsagePage() {
  const owner = await requireOwner();
  const [snapshot, requests] = await Promise.all([
    getStoreEntitlementSnapshot(owner.storeId),
    listCapacityRequests(owner.storeId),
  ]);

  if (!snapshot) {
    return <p className="text-sm text-ink-muted">Could not load store usage information.</p>;
  }

  const business = snapshot.resources.filter((r) => r.definition.category === 'business');
  const storage = snapshot.resources.filter((r) => r.definition.category === 'storage');
  const monthly = snapshot.resources.filter((r) => r.definition.category === 'third_party');

  return (
    <div className="grid min-w-0 gap-8">
      <PageHeader
        eyebrow="Subscription & Capacity"
        title="Usage & Limits"
        description="Live resource consumption, plan allowances, active add-ons, and capacity requests for your showroom."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {snapshot.enabledFeatures.has('pdf_exports') || snapshot.enabledFeatures.has('reports') ? (
              <PdfExportTrigger module="usage" label="Export PDF" />
            ) : null}
            <a href="#request-capacity" className="inline-flex items-center gap-1.5 rounded-control bg-burgundy px-4 py-2 text-xs font-semibold text-cream hover:bg-burgundy-deep">
              <PackagePlus className="h-3.5 w-3.5" /> Request Capacity
            </a>
          </div>
        }
      />

      {snapshot.overLimitResources.length > 0 ? (
        <div className="flex items-start gap-3 rounded-card border border-danger/40 bg-danger/10 p-4 text-sm text-danger">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Capacity threshold reached or exceeded</p>
            <p className="mt-0.5 text-xs">
              {snapshot.overLimitResources.map((r) => `${r.definition.label} (${r.used}/${r.effectiveLimit})`).join(', ')}.
              Existing records remain intact, but creating new items in over-limit resources is restricted until you upgrade or request additional capacity.
            </p>
          </div>
        </div>
      ) : null}

      {/* Subscription Overview */}
      <section className="grid gap-4 rounded-card border border-line bg-card p-5 shadow-rest sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gold">Current Plan</p>
          <p className="mt-1 font-display text-2xl text-burgundy">{snapshot.currentPlan?.name ?? 'Migration / Setup'}</p>
          <p className="text-xs text-ink-muted capitalize">
            {snapshot.currentPlan ? `${snapshot.currentPlan.billingCycle === 'annual' ? 'Yearly' : 'Monthly'} · ${formatINR(snapshot.currentPlan.pricePaise)}` : snapshot.subscriptionState}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gold">Status</p>
          <p className="mt-1 flex items-center gap-1.5 text-lg font-semibold capitalize text-ink">
            <ShieldCheck className="h-4 w-4 text-success" />
            {snapshot.currentPlan?.status ?? snapshot.subscriptionState}
          </p>
          <p className="text-xs text-ink-muted">Active add-ons: {snapshot.activeAddons.length}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gold">Activation Date</p>
          <p className="mt-1 text-sm font-semibold text-ink">{snapshot.currentPlan?.periodStart ?? '—'}</p>
          <p className="text-xs text-ink-muted">Expiry: {snapshot.currentPlan?.periodEnd ?? '—'}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gold">Next Renewal</p>
          <p className="mt-1 text-sm font-semibold text-ink">{snapshot.currentPlan?.renewalDate ?? '—'}</p>
          <Link href="#request-capacity" className="text-xs font-semibold text-burgundy underline">
            Request upgrade or add-on
          </Link>
        </div>
      </section>

      {/* Business Resources */}
      <section className="grid gap-3">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-burgundy" />
          <h2 className="font-display text-2xl text-burgundy">Business Resources</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {business.map((m) => <ResourceCard key={m.definition.key} m={m} />)}
        </div>
      </section>

      {/* Storage & Infrastructure */}
      <section className="grid gap-3">
        <div className="flex items-center gap-2">
          <Gauge className="h-4 w-4 text-burgundy" />
          <h2 className="font-display text-2xl text-burgundy">Storage &amp; Infrastructure</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {storage.map((m) => <ResourceCard key={m.definition.key} m={m} />)}
        </div>
      </section>

      {/* Monthly Service Usage */}
      <section className="grid gap-3">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-burgundy" />
          <h2 className="font-display text-2xl text-burgundy">Monthly Service Allowances</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {monthly.map((m) => <ResourceCard key={m.definition.key} m={m} />)}
        </div>
      </section>

      {/* Active Add-ons */}
      <section className="grid gap-3">
        <h2 className="font-display text-2xl text-burgundy">Active Add-ons</h2>
        {snapshot.activeAddons.length === 0 ? (
          <p className="rounded-card border border-dashed border-line bg-card p-6 text-center text-sm text-ink-muted">
            No active add-ons on this store.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {snapshot.activeAddons.map((a) => (
              <div key={a.id} className="rounded-card border border-line bg-card p-4 text-sm shadow-rest">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-burgundy">{a.addonName}</span>
                  <span className="rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-semibold text-success">Active</span>
                </div>
                <p className="mt-1 text-xs text-ink-muted">
                  {a.addonType === 'capacity' ? `+${a.quantity ?? 0} ${a.targetKey}` : `Feature: ${a.targetKey}`} ·{' '}
                  Activated {a.activationDate}{a.expiryDate ? ` · Expires ${a.expiryDate}` : ''}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Request Additional Capacity */}
      <CapacityRequestForm />

      {/* Capacity Request History */}
      {requests.length > 0 ? (
        <section className="grid gap-3">
          <h2 className="font-display text-xl text-burgundy">Your Capacity Requests</h2>
          <ul className="divide-y divide-line rounded-card border border-line bg-card text-sm">
            {requests.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div>
                  <p className="font-semibold text-ink">
                    {r.targetKey} {r.requestedQuantity ? `(+${r.requestedQuantity})` : ''}
                  </p>
                  <p className="text-xs text-ink-muted">{r.reason} · {formatISTDate(r.createdAt)}</p>
                  {r.adminRemarks ? <p className="mt-0.5 text-xs text-burgundy">Admin: {r.adminRemarks}</p> : null}
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                  r.status === 'approved' ? 'bg-success/10 text-success' : r.status === 'rejected' ? 'bg-danger/10 text-danger' : 'bg-gold/20 text-burgundy-deep'
                }`}>
                  {r.status}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
