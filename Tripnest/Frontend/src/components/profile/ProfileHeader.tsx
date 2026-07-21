import { useRef, useState } from 'react';
import Avatar from '../ui/Avatar';
import Badge from '../ui/Badge';
import { CameraIcon, ShieldIcon } from '../tenant/icons';
import { uploadProfilePhoto } from '../../api/profile';
import { avatarSrc, cacheProfilePhoto } from '../../lib/profilePhoto';
import { assetUrl } from '../../api/client';
import { updateSession, useSession } from '../../store/authStore';

/**
 * The gradient cover + overlapping, clickable avatar that the tenant profile has always had —
 * extracted so landlords, agents, caretakers and admins get the same page instead of a bare
 * list of form sections.
 *
 * The avatar is the control, not a decoration: clicking it opens the file picker, which is
 * what people expect and what the workspace roles previously had no way to do at all (the
 * admin account page had no photo upload, so those avatars could only ever be initials).
 */
export default function ProfileHeader({
  name,
  roleLabel,
  email,
  tripNestId,
  verified,
  photoPath,
  onPhotoChanged,
}: {
  name: string;
  roleLabel: string;
  email?: string;
  tripNestId?: string | null;
  verified: boolean;
  /** Server-stored path, used as a fallback behind the local cache. */
  photoPath?: string | null;
  onPhotoChanged?: (path: string) => void;
}) {
  const session = useSession();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Bumped after an upload so the cached data-URI is re-read without a full reload.
  const [cacheBust, setCacheBust] = useState(0);

  async function pick(file: File | undefined) {
    if (!file || busy) return;
    setBusy(true);
    setError(null);
    try {
      const path = await uploadProfilePhoto(file);
      // Local copy = instant feedback; the session path is what makes it show on the top bar,
      // the sidebar and every other device.
      if (session?.userId) await cacheProfilePhoto(session.userId, file);
      updateSession({ photoPath: path });
      setCacheBust((n) => n + 1);
      onPhotoChanged?.(path);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload that photo.');
    } finally {
      setBusy(false);
    }
  }

  const src = avatarSrc(session?.userId, photoPath, assetUrl);

  return (
    <div>
      <div className="relative h-32 overflow-hidden rounded-xl bg-gradient-to-r from-brand to-emerald-700 sm:h-40">
        {/* Same soft orbs as the tenant cover, so the roles read as one product. */}
        <div className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10" />
        <div className="absolute -bottom-20 right-24 h-48 w-48 rounded-full bg-white/5" />
        <div className="absolute -left-12 -bottom-24 h-56 w-56 rounded-full bg-white/5" />
      </div>

      <div className="px-1 sm:px-4">
        <div className="relative -mt-12 w-fit">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg"
            className="hidden"
            onChange={(e) => void pick(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            title="Change photo"
            aria-label="Change profile photo"
            className={`group relative block rounded-full ${busy ? 'opacity-60' : ''}`}
          >
            <Avatar
              key={cacheBust}
              name={name}
              src={src}
              size={96}
              className="text-2xl ring-4 ring-white"
            />
            {/* Affordance: without this the avatar looks decorative and nobody clicks it. */}
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
              <CameraIcon size={22} className="text-white" />
            </span>
            <span className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-brand text-white">
              {busy ? (
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <CameraIcon size={14} />
              )}
            </span>
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-2xl font-bold text-ink sm:text-3xl">{name}</h1>
              {verified ? <Badge tone="green">✓ Verified</Badge> : <Badge tone="gray">Not verified</Badge>}
            </div>
            <p className="mt-0.5 text-sm text-muted">
              {roleLabel}
              {email && ` · ${email}`}
            </p>
            {tripNestId && (
              <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-xs text-brand">
                <ShieldIcon size={13} /> {tripNestId}
              </p>
            )}
          </div>
        </div>

        {error && <p role="alert" className="mt-2 text-sm text-rose-600">{error}</p>}
      </div>
    </div>
  );
}
