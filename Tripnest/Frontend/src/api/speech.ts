import { ApiError, getAccessToken } from './client';
import type { LanguageCode } from './translate';

// Read-aloud, served through Core so the provider key never reaches the browser.
//
// Note this does NOT go through the usual `request()` helper: that unwraps a JSON envelope,
// and this endpoint returns raw audio bytes. Everything else (auth header, error surface)
// mirrors it.

const BASE_URL: string = import.meta.env.VITE_API_URL ?? '';

export interface SpeechSupport {
  enabled: boolean;
  languages: { value: number; name: string }[];
}

/** Which languages this deployment can actually speak. Anonymous — safe to call before sign-in. */
export async function getSpeechSupport(): Promise<SpeechSupport> {
  const res = await fetch(`${BASE_URL}/api/speech/languages`);
  if (!res.ok) return { enabled: false, languages: [] };
  const envelope = (await res.json()) as { data: SpeechSupport | null };
  return envelope.data ?? { enabled: false, languages: [] };
}

/**
 * Synthesises `text` and returns an object URL for an <audio> element.
 *
 * The caller MUST revoke the URL when done (URL.revokeObjectURL) — audio blobs are large and
 * leak for the lifetime of the document otherwise.
 */
export async function speak(text: string, language: LanguageCode): Promise<string> {
  const token = getAccessToken();
  const res = await fetch(`${BASE_URL}/api/speech`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ text, language }),
  });

  if (!res.ok) {
    // 404 means this deployment has no voice for that language — a normal state, not a fault.
    throw new ApiError(
      res.status === 404
        ? 'Read-aloud isn’t available for this language yet.'
        : 'Could not read this out. Please try again.',
      res.status,
    );
  }

  return URL.createObjectURL(await res.blob());
}
