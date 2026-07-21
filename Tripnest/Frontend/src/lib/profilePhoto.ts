// Client-side cache of the user's own profile photo.
//
// NOTE: an earlier comment here claimed Core does not serve /uploads statically and that the
// stored path 404s. That is wrong — Program.cs calls UseStaticFiles over wwwroot, and
// /uploads/profiles/<file> returns 200 image/jpeg. Acting on that stale assumption is why
// avatars showed initials everywhere except the browser that did the upload.
//
// The SERVER path is now the source of truth (see `avatarSrc`). This cache is kept only as
// instant local feedback: it renders the new photo immediately after upload, before the
// session has been refreshed with the stored path.

const KEY_PREFIX = 'tripnest.profilePhoto.';
const MAX_EDGE_PX = 512;
const JPEG_QUALITY = 0.85;

export async function cacheProfilePhoto(userId: string, file: File): Promise<void> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_EDGE_PX / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    localStorage.setItem(KEY_PREFIX + userId, canvas.toDataURL('image/jpeg', JPEG_QUALITY));
  } catch {
    // Storage quota or decode failure — the server copy still exists.
  }
}

export function getCachedProfilePhoto(userId: string | undefined): string | undefined {
  if (!userId) return undefined;
  try {
    return localStorage.getItem(KEY_PREFIX + userId) ?? undefined;
  } catch {
    return undefined;
  }
}

/**
 * Resolve the best avatar source for the signed-in user.
 *
 * Order matters: the locally cached copy wins only because it is already decoded and shows
 * instantly after an upload; the server path is what makes the photo appear on every other
 * device and after clearing browser storage. Returns undefined so Avatar falls back to initials.
 */
export function avatarSrc(
  userId: string | undefined,
  serverPath: string | null | undefined,
  toUrl: (path: string) => string,
): string | undefined {
  return getCachedProfilePhoto(userId) ?? (serverPath ? toUrl(serverPath) : undefined);
}
