import { apiPost } from './client';

// Server-side translation of short UI strings. Every unique string is translated once and
// cached on the server for a long time, so after the app's fixed text has been seen once
// this costs nothing — which is why it's cheaper to send a whole screen's labels at once
// than to translate them one at a time.
//
// Authenticated and rate-limited server-side so it can't be used as an open translation proxy.

/** Matches the backend Language enum. */
export const LANGUAGE = { english: 0, twi: 1, ga: 2, french: 3 } as const;
export type LanguageCode = (typeof LANGUAGE)[keyof typeof LANGUAGE];

/** Max strings per request; the server rejects anything larger with a 400. */
export const TRANSLATE_BATCH_LIMIT = 200;

/**
 * Translates `texts` into `language`, preserving order — result[i] corresponds to texts[i].
 *
 * English (or an unconfigured AI provider) returns the input unchanged, and any string the
 * model can't translate falls back to its original, so the caller can always render the
 * result directly without a null check.
 */
export async function translateUi(texts: string[], language: LanguageCode): Promise<string[]> {
  if (texts.length === 0 || language === LANGUAGE.english) return texts;
  if (texts.length > TRANSLATE_BATCH_LIMIT) {
    throw new Error(`translateUi: send at most ${TRANSLATE_BATCH_LIMIT} strings per request`);
  }
  const data = await apiPost<{ translations: string[] }>('/api/translate', { texts, language });
  return data.translations;
}
