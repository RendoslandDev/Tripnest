import { useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { StarIcon } from './icons';
import { submitReview } from '../../api/reviews';
import { ApiError } from '../../api/client';

/**
 * Leave a review for a completed stay.
 *
 * The form already existed — but only on MyTripsPage, an old dashboard route tenants never visit.
 * The page they actually use (tenant Bookings) had no way to review at all, so in practice guests
 * couldn't. This is the same form, reachable from the right place.
 *
 * The backend enforces the rules (must be the stay's tenant, booking Completed, one review each),
 * so the UI just needs to collect a rating and comment and report what the server says back.
 */
export default function ReviewDialog({
  open,
  onClose,
  bookingId,
  propertyId,
  propertyName,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  bookingId: string;
  propertyId: string;
  propertyName: string;
  onDone?: () => void;
}) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    if (rating < 1) {
      setError('Please choose a star rating.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await submitReview({ bookingId, propertyId, rating, comment: comment.trim() || undefined });
      onDone?.();
      onClose();
    } catch (err) {
      // The server's message is specific ("already reviewed", "only for completed bookings").
      setError(err instanceof ApiError ? err.message : 'Could not submit your review.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Write a review" subtitle={propertyName}>
      <div className="space-y-4">
        <div>
          <p className="mb-1.5 text-sm font-medium text-ink">Your rating</p>
          <div className="flex gap-1" role="radiogroup" aria-label="Star rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} star${n === 1 ? '' : 's'}`}
                onClick={() => { setRating(n); setError(null); }}
                onMouseEnter={() => setHover(n)}
                onMouseLeave={() => setHover(0)}
                className="p-0.5 transition-transform hover:scale-110"
              >
                <StarIcon
                  size={30}
                  className={(hover || rating) >= n ? 'text-amber-500' : 'text-gray-300'}
                />
              </button>
            ))}
          </div>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink">Your review (optional)</span>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={4}
            placeholder="How was the place, the host, the neighbourhood?"
            className="w-full rounded-xl border border-gray-200 p-3 text-sm outline-none focus:border-brand"
          />
        </label>

        {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}

        <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={() => void send()} disabled={saving}>
            {saving ? 'Submitting…' : 'Submit review'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
