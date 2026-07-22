import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Card from '../ui/Card';
import { ChevronRightIcon } from '../tenant/icons';

/**
 * Linked metric card in the landlord-home style: icon chip, staggered entrance
 * animation and a chevron that lights up on hover. Used across the agent /
 * caretaker / admin workspace overviews.
 */
export default function StatCard({ to, icon, label, value, sub, index = 0 }: {
  to: string;
  icon: ReactNode;
  label: string;
  value: string | number;
  sub?: ReactNode;
  index?: number;
}) {
  return (
    <Link to={to} className="no-underline">
      <Card
        className="tn-card-in tn-lift group relative h-full overflow-hidden p-5 shadow-sm"
        style={{ animationDelay: `${index * 60}ms` }}
      >
        {/* A brand accent bar that grows in from the left on hover — a small, cheap moment of life. */}
        <span className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-brand to-emerald-500 transition-transform duration-300 group-hover:scale-x-100" />
        <div className="flex items-start justify-between">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-emerald-600 text-white shadow-sm">
            {icon}
          </span>
          <ChevronRightIcon size={16} className="text-gray-300 transition-all group-hover:translate-x-0.5 group-hover:text-brand" />
        </div>
        <p className="mt-3 text-2xl font-bold tracking-tight text-ink">{value}</p>
        <p className="mt-0.5 text-sm text-muted">{label}</p>
        {sub && <p className="mt-1 text-xs">{sub}</p>}
      </Card>
    </Link>
  );
}
