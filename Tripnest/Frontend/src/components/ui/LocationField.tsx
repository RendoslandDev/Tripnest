import { useId, useState } from 'react';
import { GHANA_LOCATIONS } from '../../lib/suggestions';
import { MapPinIcon } from '../tenant/icons';

/**
 * Location text field with suggestions and a "use my current location" action.
 *
 * Deliberately a ONE-SHOT `getCurrentPosition` rather than the app's `useGeolocation` hook —
 * that hook runs a continuous `watchPosition` for the live map, which would keep the GPS awake
 * and drain battery for what is a single field entry.
 *
 * The place name comes from OpenStreetMap's Nominatim, matching the Leaflet/OSM stack already
 * used for maps. If reverse geocoding fails we still fill in the coordinates rather than
 * leaving the user with nothing after granting permission.
 */
export default function LocationField({
  value,
  onChange,
  placeholder = 'e.g. East Legon, Accra',
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const listId = useId();
  const [locating, setLocating] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  function useCurrentLocation() {
    if (!('geolocation' in navigator)) {
      setNote('This device cannot share a location.');
      return;
    }
    setLocating(true);
    setNote(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&zoom=14&lat=${latitude}&lon=${longitude}`,
            { headers: { Accept: 'application/json' } },
          );
          const data = (await res.json()) as { address?: Record<string, string>; display_name?: string };
          const a = data.address ?? {};
          // Prefer the neighbourhood/town + region, which is what people actually write,
          // over Nominatim's full comma-heavy display name.
          const place = [
            a.suburb || a.neighbourhood || a.village || a.town || a.city || a.county,
            a.state || a.region,
          ].filter(Boolean).join(', ');
          onChange(place || data.display_name || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
        } catch {
          onChange(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
          setNote('Used your coordinates — we could not look up the place name.');
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        setNote(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission was denied — type your area instead.'
            : 'Could not get your location — type your area instead.',
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          list={listId}
          className={className ?? 'w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-ink outline-none focus:border-brand'}
        />
        <button
          type="button"
          onClick={useCurrentLocation}
          disabled={locating}
          title="Use my current location"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-brand/30 bg-brand-50 px-3 py-2.5 text-xs font-semibold text-brand transition-colors hover:bg-brand hover:text-white disabled:opacity-60"
        >
          <MapPinIcon size={14} />
          {locating ? 'Locating…' : 'Use current'}
        </button>
      </div>
      <datalist id={listId}>
        {GHANA_LOCATIONS.map((l) => <option key={l} value={l} />)}
      </datalist>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  );
}
