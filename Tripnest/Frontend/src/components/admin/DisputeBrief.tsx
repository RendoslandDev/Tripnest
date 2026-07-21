import { useState } from 'react';
import Button from '../ui/Button';
import { Skeleton, SkeletonText, LoadingRegion } from '../ui/Loading';
import { getDisputeBrief, type DisputeBriefDto } from '../../api/adminWorkspace';

/**
 * AI reading-aid for a dispute: a neutral summary, the key points, and any
 * inconsistencies between the two accounts.
 *
 * Two deliberate choices:
 *  - It is **opt-in per dispute**, not auto-loaded. Each brief costs an AI call, and an
 *    admin scanning a queue of twenty shouldn't pay for twenty summaries to read three.
 *  - The disclaimer is rendered from the server's own field and sits ABOVE the content,
 *    not buried under it. The human decides; the model only speeds up reading.
 */
export default function DisputeBrief({ escrowId }: { escrowId: string }) {
  const [brief, setBrief] = useState<DisputeBriefDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setBrief(await getDisputeBrief(escrowId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not build a brief for this dispute.');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <LoadingRegion label="Reading the dispute">
        <div className="mt-3 rounded-xl border border-black/5 p-4">
          <div className="mb-3 flex items-center gap-2">
            <Skeleton circle className="h-4 w-4" />
            <Skeleton className="h-3 w-36" />
          </div>
          <SkeletonText lines={3} />
          <div className="mt-4 space-y-2">
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-3 w-2/5" />
          </div>
        </div>
      </LoadingRegion>
    );
  }

  if (error) {
    return (
      <div className="mt-3">
        <p role="alert" className="text-sm text-rose-600">{error}</p>
        <Button size="sm" variant="ghost" onClick={load}>Try again</Button>
      </div>
    );
  }

  if (!brief) {
    return (
      <Button size="sm" variant="ghost" className="mt-2" onClick={load}>
        Summarise this dispute
      </Button>
    );
  }

  return (
    <div className="mt-3 rounded-xl border border-black/5 p-4">
      <p className="mb-2 text-xs italic text-muted">{brief.disclaimer}</p>
      <p className="text-sm text-ink">{brief.brief}</p>

      {brief.keyPoints.length > 0 && (
        <>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">Key points</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-ink">
            {brief.keyPoints.map((point, i) => <li key={i}>{point}</li>)}
          </ul>
        </>
      )}

      {brief.inconsistencies.length > 0 && (
        <div className="mt-3 rounded-lg bg-amber-50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
            Worth checking
          </p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-amber-900">
            {brief.inconsistencies.map((item, i) => <li key={i}>{item}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
