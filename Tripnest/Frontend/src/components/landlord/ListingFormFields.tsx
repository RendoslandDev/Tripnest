import type { NewListingInput } from '../../api/listings';

// Field set shared by the add- and edit-listing modals.

const INPUT =
  'w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-brand';

// A native <select> with only the INPUT class keeps the browser's own arrow and metrics, so it
// sat noticeably taller/narrower than the text inputs beside it and looked out of place. Strip
// the native appearance and draw our own chevron so every control in the form matches.
const SELECT =
  `${INPUT} appearance-none cursor-pointer bg-no-repeat pr-9 ` +
  "bg-[url(\"data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='%236B7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' viewBox='0 0 24 24'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E\")] " +
  'bg-[length:1rem] bg-[position:right_0.75rem_center]';

const HELP = 'mt-1 block text-xs text-muted';

// Suggestions for the free-text fields. A datalist suggests without constraining — the user can
// still type anything, which matters because we can't enumerate every town or amenity in Ghana.
const LOCATION_SUGGESTIONS = [
  'Accra, Greater Accra', 'East Legon, Accra', 'Osu, Accra', 'Spintex, Accra', 'Tema, Greater Accra',
  'Kumasi, Ashanti', 'Tarkwa, Western Region', 'Takoradi, Western Region', 'Cape Coast, Central Region',
  'Tamale, Northern Region', 'Ho, Volta Region', 'Sunyani, Bono Region',
];

const AMENITY_SUGGESTIONS = [
  'Wifi', 'Kitchen', 'Air conditioning', 'Hot water', 'Parking', 'Security', 'Generator',
  'Furnished', 'Washing machine', 'TV', 'Water tank', 'Balcony', 'Gym', 'Swimming pool',
];

const PROPERTY_TYPES = ['Apartment', 'House', 'Room', 'Studio', 'Hostel', 'Villa'];

const STAY_TYPES = [
  { value: 0, label: 'Short term (nights)' },
  { value: 1, label: 'Long term (months)' },
  { value: 2, label: 'Student housing' },
];

// Short label in the option (a half-width select truncates long text), full rule as helper text.
const CANCELLATION_POLICIES = [
  { value: 0, label: 'Flexible', detail: 'Full refund up to 24 hours before check-in.' },
  { value: 1, label: 'Moderate', detail: 'Full refund up to 5 days before check-in.' },
  { value: 2, label: 'Strict', detail: '50% refund up to 7 days before check-in.' },
];

const STAY_TYPE_DETAIL: Record<number, string> = {
  0: 'Guests book by the night.',
  1: 'Billed monthly — the first period is charged upfront, the rest as rent invoices.',
  2: 'Long-term terms aimed at students; unlocks the student discount.',
};

export function FieldLabel({ children }: { children: React.ReactNode }) {
  return <span className="mb-1.5 block text-sm font-medium text-ink">{children}</span>;
}

interface ListingFieldsProps {
  form: NewListingInput;
  set: <K extends keyof NewListingInput>(key: K, value: NewListingInput[K]) => void;
  autoFocusTitle?: boolean;
}

export default function ListingFields({ form, set, autoFocusTitle = false }: ListingFieldsProps) {
  return (
    <>
      <label className="block">
        <FieldLabel>Title</FieldLabel>
        <input
          autoFocus={autoFocusTitle}
          value={form.title}
          onChange={(e) => set('title', e.target.value)}
          placeholder="2-Bedroom Apartment near KNUST"
          className={INPUT}
        />
      </label>

      <label className="block">
        <FieldLabel>Description</FieldLabel>
        <textarea
          value={form.description}
          onChange={(e) => set('description', e.target.value)}
          rows={3}
          placeholder="What makes this place great to stay in?"
          className={`${INPUT} resize-y`}
        />
      </label>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block">
          <FieldLabel>Location</FieldLabel>
          <input
            value={form.location}
            onChange={(e) => set('location', e.target.value)}
            placeholder="Tarkwa, Western Region"
            list="tn-location-suggestions"
            className={INPUT}
          />
          <datalist id="tn-location-suggestions">
            {LOCATION_SUGGESTIONS.map((l) => <option key={l} value={l} />)}
          </datalist>
        </label>
        <label className="block">
          <FieldLabel>Property type</FieldLabel>
          <select
            value={form.propertyType}
            onChange={(e) => set('propertyType', e.target.value)}
            className={SELECT}
          >
            {PROPERTY_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <label className="block">
          <FieldLabel>Bedrooms</FieldLabel>
          <input
            type="number"
            min={0}
            value={form.bedrooms}
            onChange={(e) => set('bedrooms', Math.max(0, Number(e.target.value)))}
            className={INPUT}
          />
        </label>
        <label className="block">
          <FieldLabel>Bathrooms</FieldLabel>
          <input
            type="number"
            min={0}
            value={form.bathrooms}
            onChange={(e) => set('bathrooms', Math.max(0, Number(e.target.value)))}
            className={INPUT}
          />
        </label>
        <label className="block col-span-2 sm:col-span-1">
          <FieldLabel>Rent / month</FieldLabel>
          <div className="flex items-center rounded-lg border border-gray-200 bg-white px-3 focus-within:border-brand">
            <span className="text-xs text-muted">GH₵</span>
            <input
              type="number"
              min={0}
              value={form.monthlyRent || ''}
              onChange={(e) => set('monthlyRent', Math.max(0, Number(e.target.value)))}
              className="w-full bg-transparent px-2 py-2.5 text-sm text-ink outline-none"
            />
          </div>
        </label>
        <label className="block col-span-2 sm:col-span-1">
          <FieldLabel>Rate / night</FieldLabel>
          <div className="flex items-center rounded-lg border border-gray-200 bg-white px-3 focus-within:border-brand">
            <span className="text-xs text-muted">GH₵</span>
            <input
              type="number"
              min={0}
              value={form.dailyRate ?? ''}
              onChange={(e) => set('dailyRate', e.target.value === '' ? undefined : Math.max(0, Number(e.target.value)))}
              placeholder="auto"
              className="w-full bg-transparent px-2 py-2.5 text-sm text-ink outline-none"
            />
          </div>
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block">
          <FieldLabel>Stay type</FieldLabel>
          <select
            value={form.stayType}
            onChange={(e) => set('stayType', Number(e.target.value))}
            className={SELECT}
          >
            {STAY_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
          <span className={HELP}>{STAY_TYPE_DETAIL[form.stayType] ?? ''}</span>
        </label>
        <label className="block">
          <FieldLabel>Cancellation policy</FieldLabel>
          <select
            value={form.cancellationPolicy}
            onChange={(e) => set('cancellationPolicy', Number(e.target.value))}
            className={SELECT}
          >
            {CANCELLATION_POLICIES.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
          <span className={HELP}>
            {CANCELLATION_POLICIES.find((p) => p.value === form.cancellationPolicy)?.detail ?? ''}
          </span>
        </label>
      </div>

      <label className="block">
        <FieldLabel>Amenities</FieldLabel>
        <input
          value={form.amenities}
          onChange={(e) => set('amenities', e.target.value)}
          placeholder="Wifi, Kitchen, Air conditioning (comma-separated)"
          className={INPUT}
        />
        <span className={HELP}>Comma-separated. Tap a chip to add one.</span>
        <span className="mt-2 flex flex-wrap gap-1.5">
          {AMENITY_SUGGESTIONS.map((a) => {
            const listed = (form.amenities ?? '')
              .split(',')
              .map((x) => x.trim().toLowerCase())
              .filter(Boolean);
            const already = listed.includes(a.toLowerCase());
            return (
              <button
                key={a}
                type="button"
                disabled={already}
                onClick={() =>
                  set('amenities', [...(form.amenities ?? '').split(',').map((x) => x.trim()).filter(Boolean), a].join(', '))
                }
                className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${
                  already
                    ? 'cursor-default border-brand bg-brand-50 text-brand'
                    : 'border-gray-200 text-muted hover:border-brand hover:text-brand'
                }`}
              >
                {already ? `✓ ${a}` : `+ ${a}`}
              </button>
            );
          })}
        </span>
      </label>
    </>
  );
}
