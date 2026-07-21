import { useAsync } from '../../hooks/useAsync';
import { getListingQualityReport } from '../../api/properties';
import { ProgressRing, Skeleton, SkeletonText, LoadingRegion } from '../ui/Loading';

/**
 * The listing coach: a 0–100 score with the specific checks behind it.
 *
 * The score is computed in code server-side (deterministic completeness checks); only the
 * suggestions and photo notes come from the model. That distinction is surfaced in the UI
 * so an owner knows which parts are facts about their listing and which are advice.
 *
 * The loading state mirrors the final layout — ring on the left, checklist on the right —
 * so nothing shifts when the (AI-backed, therefore slow) response lands.
 */
export default function ListingQualityReport({ propertyId }: { propertyId: string }) {
  const state = useAsync(() => getListingQualityReport(propertyId), [propertyId]);

  if (state.loading) {
    return (
      <LoadingRegion label="Checking your listing">
        <div className="rounded-2xl border border-black/5 p-5">
          <div className="flex items-center gap-5">
            <Skeleton circle className="h-24 w-24 shrink-0" />
            <div className="min-w-0 flex-1">
              <Skeleton className="mb-2 h-4 w-40" />
              <SkeletonText lines={2} />
            </div>
          </div>
          <div className="mt-5 space-y-2.5">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton circle className="h-5 w-5 shrink-0" />
                <Skeleton className="h-3.5 w-2/3" />
              </div>
            ))}
          </div>
        </div>
      </LoadingRegion>
    );
  }

  if (state.error) {
    return (
      <p role="alert" className="rounded-2xl border border-black/5 p-5 text-sm text-rose-600">
        {state.error.message || 'Could not check this listing right now.'}
      </p>
    );
  }
  if (!state.data) return null;

  const { score, checks, aiSuggestions, photoNotes } = state.data;
  const tone = score >= 80 ? 'brand' : score >= 50 ? 'amber' : 'rose';
  const verdict = score >= 80 ? 'Strong listing' : score >= 50 ? 'Needs a little work' : 'Needs attention';
  const failed = checks.filter((c) => !c.passed);

  return (
    <div className="rounded-2xl border border-black/5 p-5">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <ProgressRing ratio={score / 100} tone={tone}>
          <span className="text-2xl font-bold tabular-nums text-ink">{score}</span>
          <span className="text-[10px] uppercase tracking-wide text-muted">out of 100</span>
        </ProgressRing>
        <div className="min-w-0">
          <h3 className="text-base font-bold text-ink">{verdict}</h3>
          <p className="mt-1 text-sm text-muted">
            {failed.length === 0
              ? 'Every completeness check passed.'
              : `${failed.length} of ${checks.length} checks need attention.`}
          </p>
        </div>
      </div>

      <ul className="mt-5 space-y-2.5">
        {checks.map((check) => (
          <li key={check.name} className="flex gap-3">
            <span
              aria-hidden="true"
              className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold text-white ${
                check.passed ? 'bg-brand' : 'bg-rose-500'
              }`}
            >
              {check.passed ? '✓' : '!'}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink">{check.name}</p>
              <p className="text-xs text-muted">{check.detail}</p>
            </div>
          </li>
        ))}
      </ul>

      {aiSuggestions.length > 0 && (
        <div className="mt-5 rounded-xl bg-brand-50 p-4">
          {/* Labelled as suggestions, not checks — these come from the model, the score doesn't. */}
          <p className="mb-2 text-sm font-semibold text-ink">Suggested improvements</p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
            {aiSuggestions.map((s, i) => <li key={i}>{s}</li>)}
          </ul>
        </div>
      )}

      {photoNotes.length > 0 && (
        <div className="mt-3 rounded-xl border border-black/5 p-4">
          <p className="mb-2 text-sm font-semibold text-ink">On your photos</p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
            {photoNotes.map((n, i) => <li key={i}>{n}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
