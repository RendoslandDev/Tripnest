import { Link } from 'react-router-dom';
import type { EarningsSummary, Listing } from '../../types';
import { formatCedi } from '../../lib/format';
import {
  ShieldIcon, KeyIcon, CardIcon, ChevronRightIcon, StarIcon,
} from '../tenant/icons';

/**
 * Landlord counterpart to the tenant home hero.
 *
 * The landlord dashboard opened straight onto stat tiles while the tenant side got a full
 * branded hero, so the host experience read as the plainer half of the same product. This
 * uses the same gradient language deliberately — but a host doesn't need a search bar, so
 * the panel carries what they actually open the page to check: what's live, what's earning,
 * and whether anything is blocking them from being bookable.
 */
export default function LandlordHero({
  firstName,
  listings,
  earnings,
  verified,
  action,
}: {
  firstName: string;
  listings: Listing[];
  earnings: EarningsSummary | null;
  verified: boolean;
  /** The "List a property" trigger, owned by the page so it keeps its modal state. */
  action?: React.ReactNode;
}) {
  const published = listings.filter((l) => l.status === 'published').length;
  const notLive = listings.length - published;

  return (
    <section className="tn-rise overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-600 p-6 text-white sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold sm:text-4xl">
            Welcome back, <span className="text-emerald-200">{firstName}</span>
          </h1>
          <p className="mt-2 max-w-md text-sm text-emerald-100">
            {listings.length === 0
              ? 'List your first property to start earning on TripNest.'
              : published === 0
                ? 'None of your properties are live yet — publish one to start taking bookings.'
                : `${published} of your ${listings.length} propert${listings.length === 1 ? 'y is' : 'ies are'} live and bookable.`}
          </p>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>

      {/* Same white-panel-on-gradient device as the tenant hero, carrying host figures. */}
      <div className="mt-6 grid grid-cols-1 gap-px overflow-hidden rounded-2xl bg-gray-200 sm:grid-cols-3">
        <HeroStat
          to="/landlord/listings"
          icon={<KeyIcon size={18} />}
          label="Live listings"
          value={`${published}`}
          sub={notLive > 0 ? `${notLive} not live yet` : 'all published'}
        />
        <HeroStat
          to="/landlord/earnings"
          icon={<CardIcon size={18} />}
          label="Earned this month"
          value={earnings ? formatCedi(earnings.thisMonth) : '—'}
          sub={earnings ? `${formatCedi(earnings.lifetime)} all-time` : 'not available yet'}
        />
        <HeroStat
          to="/landlord/reviews"
          icon={<StarIcon size={18} />}
          label="Reputation"
          value={verified ? 'Verified host' : 'Unverified'}
          sub={verified ? 'badge shown on your listings' : 'verify to publish'}
        />
      </div>

      {/* Verification gates publishing, so an unverified host is told plainly rather than
          discovering it when a listing refuses to go live. */}
      {!verified && (
        <Link
          to="/get-verified"
          className="mt-4 flex items-center gap-2 rounded-xl bg-white/15 px-4 py-3 text-sm text-white no-underline backdrop-blur-sm transition-colors hover:bg-white/25"
        >
          <ShieldIcon size={16} />
          <span className="flex-1">
            Verify your identity to publish listings and receive payouts.
          </span>
          <ChevronRightIcon size={16} />
        </Link>
      )}
    </section>
  );
}

function HeroStat({
  to, icon, label, value, sub,
}: {
  to: string;
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <Link to={to} className="group bg-white p-4 no-underline transition-colors hover:bg-brand-50">
      <span className="flex items-center gap-2 text-brand">
        {icon}
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted">{label}</span>
      </span>
      <span className="mt-1.5 block truncate text-xl font-bold text-ink">{value}</span>
      <span className="block truncate text-xs text-muted">{sub}</span>
    </Link>
  );
}
