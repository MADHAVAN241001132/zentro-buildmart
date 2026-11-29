import Link from 'next/link';
import { startOnboardingAction } from './actions';
import { STEP_TITLES } from '@/lib/onboarding/rules';
import { listOnboardings } from '@/lib/services/onboarding';
import { formatIST } from '@/lib/format-ist';
import { DeleteOnboardingButton } from '@/components/admin/delete-onboarding-button';

export const dynamic = 'force-dynamic';

export default async function OnboardingListPage() {
  const rows = await listOnboardings();
  const incompleteCount = rows.filter((r) => r.status !== 'completed').length;

  return (
    <div className="grid min-w-0 gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Stores</p>
          <h1 className="font-display text-3xl text-burgundy">Store onboarding</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Drafts are saved after every step. Resume any draft from its last completed step ({incompleteCount} incomplete).
          </p>
        </div>
        <form action={startOnboardingAction}>
          <button type="submit" className="min-h-[42px] rounded-control bg-burgundy px-5 py-2.5 text-sm font-semibold text-cream hover:bg-burgundy-deep transition-colors">
            Start a new store
          </button>
        </form>
      </header>

      {rows.length === 0 ? (
        <p className="rounded-card border border-dashed border-line bg-card px-6 py-10 text-center text-ink-muted">No onboarding drafts yet.</p>
      ) : (
        <ul className="grid min-w-0 gap-3">
          {rows.map((row) => {
            const isComplete = row.status === 'completed';
            const displayName = row.storeName ?? 'Untitled store';
            const lastCompletedTitle =
              row.lastCompletedStep > 0
                ? STEP_TITLES[Math.min(row.lastCompletedStep, 8) - 1]
                : 'Not started';

            return (
              <li
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-card p-4 shadow-xs"
              >
                <div className="grid min-w-0 gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-ink">{displayName}</p>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        isComplete
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-gold/20 text-burgundy'
                      }`}
                    >
                      {isComplete ? 'Activated' : 'Incomplete Draft'}
                    </span>
                  </div>
                  <p className="text-xs text-ink-muted">
                    {row.ownerName ? `Owner: ${row.ownerName} · ` : ''}
                    {isComplete
                      ? 'All 8 steps completed'
                      : `Progress: Step ${row.currentStep} of 8 · Last completed: ${
                          row.lastCompletedStep > 0 ? `Step ${row.lastCompletedStep} (${lastCompletedTitle})` : 'None'
                        }`}
                  </p>
                  <p className="text-[11px] text-ink-muted">Last modified: {formatIST(row.updatedAt)}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/admin/onboarding/${row.id}?step=${isComplete ? 8 : row.currentStep}`}
                    className="inline-flex min-h-[38px] items-center rounded-control border border-burgundy/30 bg-burgundy/5 px-3.5 py-1.5 text-xs font-semibold text-burgundy hover:bg-burgundy/10 transition-colors"
                  >
                    {isComplete ? 'View' : 'Resume Onboarding'}
                  </Link>
                  {!isComplete ? (
                    <DeleteOnboardingButton onboardingId={row.id} storeName={displayName} />
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
