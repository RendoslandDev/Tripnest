import { useEffect, useRef, useState } from 'react';
import { getSpeechSupport, speak } from '../../api/speech';
import { getLanguage, languageToBackend, useT } from '../../lib/i18n';
import { localSpeechFor } from '../../lib/localSpeech';
import type { LanguageCode } from '../../api/translate';
import { SpeakerIcon } from '../tenant/icons';

/**
 * "Listen" control for a passage of text.
 *
 * Built for the person who cannot read the screen — someone signing a tenancy agreement they
 * can't read is the case that matters. Three deliberate choices:
 *
 *  - **Never autoplays.** Sound that starts on its own is hostile on a shared device, on
 *    metered data, and to screen-reader users who already have speech.
 *  - **Hides itself when the deployment has no voice** for the current language, rather than
 *    offering a button that always fails.
 *  - **Revokes the object URL** on stop and unmount — audio blobs are large and would otherwise
 *    leak for the life of the page.
 */
export default function ListenButton({
  text,
  label,
  className = '',
}: {
  text: string;
  /** Overrides the default button text, e.g. "Listen to the terms". */
  label?: string;
  className?: string;
}) {
  const t = useT();
  const [available, setAvailable] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);

  const language = languageToBackend(getLanguage());

  useEffect(() => {
    let active = true;
    async function check() {
      // An offline provider (nano-twi) makes the control available with no server round-trip.
      if (localSpeechFor(language as LanguageCode)) {
        if (active) setAvailable(true);
        return;
      }
      try {
        const support = await getSpeechSupport();
        if (active) setAvailable(support.enabled && support.languages.some((l) => l.value === language));
      } catch {
        if (active) setAvailable(false);
      }
    }
    void check();
    return () => { active = false; };
  }, [language]);

  // Release the blob and stop playback when this unmounts mid-listen.
  useEffect(() => () => {
    audioRef.current?.pause();
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
  }, []);

  function stop() {
    audioRef.current?.pause();
    audioRef.current = null;
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
    setPlaying(false);
  }

  async function start() {
    setLoading(true);
    setError(null);
    try {
      // Offline first when available (free, private, works without a connection); the server
      // route is the fallback. Either way we end up with an object URL to play.
      const local = localSpeechFor(language as LanguageCode);
      let url: string;
      if (local) {
        const blob = await local.synthesize(text, language as LanguageCode);
        url = blob ? URL.createObjectURL(blob) : await speak(text, language as 0 | 1 | 2 | 3);
      } else {
        url = await speak(text, language as 0 | 1 | 2 | 3);
      }
      urlRef.current = url;
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = stop;
      audio.onerror = () => { setError(t('Playback failed.')); stop(); };
      await audio.play();
      setPlaying(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read this out.');
    } finally {
      setLoading(false);
    }
  }

  // Nothing to offer: no voice for this language on this deployment.
  if (available !== true || !text.trim()) return null;

  return (
    <span className={className}>
      <button
        type="button"
        onClick={() => (playing ? stop() : void start())}
        disabled={loading}
        aria-label={playing ? t('Stop reading') : (label ?? t('Listen'))}
        className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand-50 px-3.5 py-1.5 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white disabled:opacity-60"
      >
        <SpeakerIcon size={16} muted={playing} />
        {loading ? t('Preparing…') : playing ? t('Stop') : (label ?? t('Listen'))}
      </button>
      {error && <span role="alert" className="ml-2 text-xs text-rose-600">{error}</span>}
    </span>
  );
}
