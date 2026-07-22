import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Property } from '../../types';
import { formatCedi } from '../../lib/format';
import { useSavedIds, toggleSaved } from '../../store/savedStore';
import { AmenityIcon, MapPinIcon, ShieldIcon, StarIcon } from './icons';

// The tour player (and its clip stores) loads on demand — most visitors
// never open it, and it's the heaviest part of the marketplace bundle.
const VirtualTour = lazy(() => import('./tour/VirtualTour'));

interface PropertyCardProps {
  property: Property;
  initialSaved?: boolean;
  onToggleSave?: (id: string) => void;
}

export default function PropertyCard({ property, initialSaved = false, onToggleSave }: PropertyCardProps) {
  // The shared wishlist store is the truth once loaded; initialSaved only
  // covers the first paint (e.g. the Saved page, where everything is saved).
  const savedIds = useSavedIds();
  const saved = savedIds ? savedIds.has(property.id) : initialSaved;
  const [tourOpen, setTourOpen] = useState(false);

  const toggleSave = (e: React.MouseEvent) => {
    e.preventDefault();
    void toggleSaved(property.id);
    onToggleSave?.(property.id);
  };

  const openTour = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setTourOpen(true);
  };

  return (
    <>
    <Link
      to={`/property/${property.id}`}
      className="group block overflow-hidden rounded-2xl border border-black/5 bg-white no-underline shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-18px_rgba(8,6,13,.35)]"
    >
      <div className="relative h-48 overflow-hidden bg-gradient-to-br from-brand-100 to-emerald-50">
        {property.photos && property.photos.length > 0 ? (
          // The listing photo — the whole point of a rental card. Subtle zoom on hover gives the
          // card life without shifting anything around it.
          <img
            src={property.photos[0]}
            alt={property.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          // No photo yet — a branded placeholder that still looks intentional, not broken.
          <div className="flex h-full w-full items-center justify-center text-brand/30">
            <ShieldIcon size={40} />
          </div>
        )}
        {/* Soft bottom scrim so white pills stay legible over any photo. */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/25 to-transparent" />
        {/* Click the image to start the immersive virtual tour. */}
            <button
            type="button"
            onClick={openTour}
            aria-label={`Start virtual tour of ${property.title}`}
            className="absolute inset-0 z-10 flex items-center justify-center bg-black/0 transition-colors hover:bg-black/15 focus-visible:bg-black/15"
        >
          <span className="flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-ink opacity-0 shadow transition-opacity group-hover:opacity-100 focus-visible:opacity-100">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8 5v14l11-7z" /></svg>
            Virtual tour
          </span>

        </button>
        {property.verified && (
          <span className="absolute left-3 top-3 z-20 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[11px] font-semibold text-brand">
            <ShieldIcon size={12} /> Verified
          </span>
        )}
        <button
          aria-label={saved ? 'Unsave property' : 'Save property'}
          onClick={toggleSave}
          className={`absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 ${
            saved ? 'text-rose-500' : 'text-gray-500 hover:text-rose-500'
          }`}
        >
          <svg width={16} height={16} viewBox="0 0 24 24" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>
        {property.tag && (
          <span className="absolute bottom-3 left-3 z-20 rounded-md bg-ink/80 px-2 py-1 text-[11px] font-semibold text-white">
            {property.tag}
          </span>
        )}
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 flex-1 truncate font-semibold text-ink group-hover:text-brand">{property.title}</h3>
          {property.rating > 0 && (
            <span className="flex shrink-0 items-center gap-1 text-xs text-ink">
              <StarIcon size={13} className="text-amber-400" />
              <span className="font-semibold">{property.rating}</span>
            </span>
          )}
        </div>
        <p className="flex items-center gap-1 text-sm text-muted">
          <MapPinIcon size={13} /> {property.location}
        </p>

        {/* Top three amenities only — a wall of chips is noise on a card. */}
        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1">
          {property.amenities.slice(0, 3).map((a) => (
            <span key={a} className="flex items-center gap-1 text-xs text-muted">
              <AmenityIcon name={a} /> {a}
            </span>
          ))}
          {property.amenities.length > 3 && (
            <span className="text-xs text-muted">+{property.amenities.length - 3} more</span>
          )}
        </div>

        <div className="mt-3 flex items-end justify-between border-t border-gray-100 pt-3">
          <p className="text-lg font-bold text-ink">
            {formatCedi(property.price)}
            <span className="text-xs font-normal text-muted"> / {property.period}</span>
          </p>
          {property.reviews > 0 && (
            <span className="text-xs text-muted">
              {property.reviews} review{property.reviews === 1 ? '' : 's'}
            </span>
          )}
        </div>
      </div>
    </Link>
    {/* VirtualTour portals itself to document.body. */}
    {tourOpen && (
      <Suspense fallback={null}>
        <VirtualTour propertyId={property.id} onClose={() => setTourOpen(false)} />
      </Suspense>
    )}
    </>
  );
}
