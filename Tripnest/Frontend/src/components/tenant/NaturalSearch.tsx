import { useEffect, useRef, useState } from 'react';
import Button from '../ui/Button';
import PropertyCard from './PropertyCard';
import { SkeletonCard, LoadingRegion } from '../ui/Loading';
import { searchPropertiesNatural, type NaturalSearchResult } from '../../api/properties';
import { ApiError } from '../../api/client';

/**
 * Plain-language search — "two-bed in Osu under 500 a night with wifi".
 *
 * The interesting UI problem here is that the model round-trip takes seconds, and a bare
 * spinner makes people retype. So while it works, we narrate what's happening in stages
 * ("reading your words" → "matching listings"), then show the parsed filters back as
 * chips. Showing what it *understood* is what makes a wrong result recoverable: the user
 * can see it heard "Osu" as the location and fix the phrasing, instead of guessing.
 *
 * The stage copy is time-based, not progress-based — the server reports no intermediate
 * progress, so this is honest narration of a known sequence, never a fake percentage.
 */

const STAGES = [
  { at: 0, label: 'Reading your words' },
  { at: 1200, label: 'Working out the filters' },
  { at: 2600, label: 'Matching listings' },
  { at: 5000, label: 'Almost there' },
];

const EXAMPLES = [
  'two bedroom in East Legon under 800 a night',
  'student room near UG with wifi',
  'short stay in Osu with a kitchen and AC',
];

export default function NaturalSearch() {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<NaturalSearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState(STAGES[0].label);
  const [error, setError] = useState<string | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  async function run(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;

    setLoading(true);
    setError(null);
    setResult(null);
    setStage(STAGES[0].label);

    timers.current.forEach(clearTimeout);
    timers.current = STAGES.slice(1).map((s) => setTimeout(() => setStage(s.label), s.at));

    try {
      setResult(await searchPropertiesNatural(trimmed));
    } catch (err) {
      // 400 here almost always means AI isn't configured on this deployment — say so
      // plainly and point at the normal filters rather than showing a dead end.
      setError(
        err instanceof ApiError && err.statusCode === 400
          ? "Plain-language search isn't available right now — use the filters above instead."
          : err instanceof Error ? err.message : 'Search failed. Please try again.',
      );
    } finally {
      timers.current.forEach(clearTimeout);
      setLoading(false);
    }
  }

  const criteriaChips = result ? describeCriteria(result.criteria) : [];

  return (
    <section className="mb-8 rounded-2xl border border-black/5 p-5">
      <h2 className="text-base font-bold text-ink">Describe what you want</h2>
      <p className="mb-3 text-sm text-muted">Say it however you'd say it to a friend.</p>

      <form
        onSubmit={(e) => { e.preventDefault(); void run(query); }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="two bedroom in Osu under 600 a night with wifi"
          className="flex-1 rounded-full border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-brand"
        />
        <Button type="submit" disabled={loading || !query.trim()}>
          {loading ? 'Searching…' : 'Search'}
        </Button>
      </form>

      {!result && !loading && !error && (
        <div className="mt-3 flex flex-wrap gap-2">
          {EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => { setQuery(example); void run(example); }}
              className="rounded-full border border-black/10 px-3 py-1 text-xs text-muted transition-colors hover:border-brand hover:text-brand"
            >
              {example}
            </button>
          ))}
        </div>
      )}

      {loading && (
        <LoadingRegion label={stage}>
          <p className="mt-4 text-sm font-medium text-brand" aria-hidden="true">{stage}…</p>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        </LoadingRegion>
      )}

      {error && <p role="alert" className="mt-4 text-sm text-rose-600">{error}</p>}

      {result && !loading && (
        <div className="mt-4">
          {criteriaChips.length > 0 && (
            <div className="mb-3">
              <p className="mb-1.5 text-xs uppercase tracking-wide text-muted">What we understood</p>
              <div className="flex flex-wrap gap-1.5">
                {criteriaChips.map((chip) => (
                  <span key={chip} className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand">
                    {chip}
                  </span>
                ))}
              </div>
            </div>
          )}

          {result.results.length === 0 ? (
            <p className="text-sm text-muted">
              Nothing matched that. Try loosening one detail — the price cap or the area.
            </p>
          ) : (
            <>
              <p className="mb-3 text-sm text-muted">
                {result.totalCount} {result.totalCount === 1 ? 'match' : 'matches'}
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {result.results.map((property) => (
                  <PropertyCard key={property.id} property={property} />
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}

const STAY_TYPES = ['Short term', 'Long term', 'Student'];

/** Turns the parsed criteria into readable chips, skipping anything the model didn't fill in. */
function describeCriteria(criteria: NaturalSearchResult['criteria']): string[] {
  const chips: string[] = [];
  if (criteria.location) chips.push(criteria.location);
  if (criteria.propertyType) chips.push(criteria.propertyType);
  if (typeof criteria.stayType === 'number' && STAY_TYPES[criteria.stayType]) {
    chips.push(STAY_TYPES[criteria.stayType]);
  }
  if (criteria.minBedrooms || criteria.maxBedrooms) {
    const min = criteria.minBedrooms;
    const max = criteria.maxBedrooms;
    chips.push(min && max ? (min === max ? `${min} bed` : `${min}–${max} beds`) : `${min ?? max}+ beds`);
  }
  if (criteria.minPrice || criteria.maxPrice) {
    if (criteria.minPrice && criteria.maxPrice) chips.push(`GHS ${criteria.minPrice}–${criteria.maxPrice}`);
    else if (criteria.maxPrice) chips.push(`under GHS ${criteria.maxPrice}`);
    else chips.push(`over GHS ${criteria.minPrice}`);
  }
  if (criteria.amenities) chips.push(...criteria.amenities.split(',').map((a) => a.trim()).filter(Boolean));
  return chips;
}
