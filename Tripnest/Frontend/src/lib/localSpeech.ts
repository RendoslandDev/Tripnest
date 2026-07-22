import type { LanguageCode } from '../api/translate';

/**
 * Registration point for an OFFLINE, in-browser text-to-speech provider (nano-twi).
 *
 * Why a seam instead of a direct integration: nano-twi runs sherpa-onnx compiled to WASM with a
 * ~26MB model bundle. That's the better long-term answer for Twi — zero cost per playback, works
 * with no connection, and the text never leaves the device — but it needs the model hosted and a
 * WASM build validated in a real browser. So `ListenButton` calls THIS, and it stays empty until
 * a provider is registered, at which point read-aloud goes offline with no change to any caller.
 *
 * To wire nano-twi (see docs/nano-twi.md):
 *   registerLocalSpeech({
 *     supports: (lang) => lang === LANGUAGE.twi,
 *     synthesize: async (text) => await nanoTwi.tts(text),   // returns a playable Blob
 *   });
 */

export interface LocalSpeechProvider {
  /** True when this provider can speak the language entirely on-device. */
  supports(language: LanguageCode): boolean;
  /** Synthesise to an audio Blob, or null to let the caller fall back to the server. */
  synthesize(text: string, language: LanguageCode): Promise<Blob | null>;
}

let provider: LocalSpeechProvider | null = null;

/** Install the offline provider. Call once at startup, after its model has loaded. */
export function registerLocalSpeech(p: LocalSpeechProvider): void {
  provider = p;
}

/** The offline provider for this language, or null — in which case use the server route. */
export function localSpeechFor(language: LanguageCode): LocalSpeechProvider | null {
  return provider?.supports(language) ? provider : null;
}
