import { useState } from 'react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import { useAsync } from '../../hooks/useAsync';
import { getMyProfile, updateMyProfile } from '../../api/profile';
import { ApiError } from '../../api/client';
import { Skeleton } from '../ui/Loading';

/**
 * Legal name (read-only once verified) plus the username, which is the handle a user CAN change.
 *
 * The server binds `FullName` to the Ghana Card once identity is verified and rejects any change
 * with "Your name is locked to your verified Ghana Card identity" — that name is what gets printed
 * on the TripNest ID card and on rental agreements, so letting someone verify as one person and
 * then issue documents as another would defeat the whole verification premise.
 *
 * The UI previously showed a freely editable name box and no username field at all, so a verified
 * user could only discover the rule by typing a new name and watching the save fail. This states
 * the rule up front and offers the handle they can actually change.
 */
export default function DisplayNameCard() {
  const state = useAsync(getMyProfile, []);
  const [username, setUsername] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (state.loading) {
    return (
      <Card className="p-6">
        <Skeleton className="mb-3 h-4 w-32" />
        <Skeleton className="mb-2 h-9 w-full" />
        <Skeleton className="h-9 w-full" />
      </Card>
    );
  }
  if (!state.data) return null;

  const profile = state.data;
  const current = username ?? profile.username ?? '';
  const dirty = current.trim() !== (profile.username ?? '');

  async function save() {
    const value = current.trim();
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      await updateMyProfile({ username: value });
      setSaved(true);
    } catch (err) {
      // The server returns a clean 400 for a taken handle — surface its wording, not ours.
      setError(err instanceof ApiError ? err.message : 'Could not save your username.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="p-6">
      <h2 className="text-base font-semibold text-ink">Your name</h2>

      <div className="mt-4">
        <label className="block text-sm font-medium text-ink" htmlFor="legal-name">Legal name</label>
        <input
          id="legal-name"
          value={profile.fullName}
          readOnly={profile.isVerified}
          disabled={profile.isVerified}
          className={`mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${
            profile.isVerified
              ? 'cursor-not-allowed border-gray-200 bg-gray-50 text-muted'
              : 'border-gray-200 text-ink focus:border-brand'
          }`}
        />
        <p className="mt-1.5 text-xs text-muted">
          {profile.isVerified ? (
            <>
              Locked to your verified Ghana Card identity. This is the name printed on your
              TripNest ID card and on any agreement you sign, so it can't be changed.
            </>
          ) : (
            <>Editable until you verify your identity — after that it's fixed to your Ghana Card.</>
          )}
        </p>
      </div>

      <div className="mt-5">
        <label className="block text-sm font-medium text-ink" htmlFor="username">Username</label>
        <input
          id="username"
          value={current}
          onChange={(e) => { setUsername(e.target.value); setSaved(false); setError(null); }}
          placeholder="e.g. kwame_accra"
          className="mt-1 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand"
        />
        <p className="mt-1.5 text-xs text-muted">
          A handle you choose, and the one thing about your name you can change. Must be unique.
        </p>

        {error && <p role="alert" className="mt-2 text-sm text-rose-600">{error}</p>}
        {saved && !error && <p className="mt-2 text-sm text-brand">Username saved.</p>}

        <Button className="mt-3" size="sm" disabled={!dirty || saving} onClick={() => void save()}>
          {saving ? 'Saving…' : 'Save username'}
        </Button>
      </div>
    </Card>
  );
}
