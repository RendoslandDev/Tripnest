import { useState } from 'react';
import Card from '../ui/Card';
import {
  LANGUAGES,
  getLanguage,
  setLanguage as setAppLanguage,
  languageToBackend,
  useT,
  type Language,
} from '../../lib/i18n';
import { updateMyProfile } from '../../api/profile';

/**
 * Language picker, extracted so every role can have one.
 *
 * It was previously inlined in the tenant settings page, which meant landlords, agents,
 * caretakers and admins had no way to change language at all — the feature existed but was
 * reachable from exactly one of five route trees.
 *
 * Two writes happen per change, deliberately:
 *  - `setAppLanguage` flips the local store so every translated surface re-renders instantly
 *    (waiting on a round-trip to re-label the UI feels broken).
 *  - `updateMyProfile` persists it, so the server can write notifications and AI replies in
 *    the same language on the next session. That call is best-effort: failing to persist
 *    shouldn't undo the switch the user just watched happen.
 */
export default function LanguageCard() {
  const t = useT();
  const [language, setLanguage] = useState<Language>(getLanguage());
  const [saveFailed, setSaveFailed] = useState(false);

  function choose(code: Language) {
    setLanguage(code);
    setAppLanguage(code);
    setSaveFailed(false);
    updateMyProfile({ preferredLanguage: languageToBackend(code) }).catch(() => setSaveFailed(true));
  }

  return (
    <Card className="p-6">
      <h2 className="text-base font-semibold text-ink">{t('Language')}</h2>
      <p className="mb-4 text-sm text-muted">
        {t('Changes the app immediately, and the language we write to you in.')}
      </p>

      <div role="radiogroup" aria-label={t('Language')} className="flex flex-wrap gap-2">
        {LANGUAGES.map((option) => {
          const active = option.code === language;
          return (
            <button
              key={option.code}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => choose(option.code)}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                active
                  ? 'border-brand bg-brand text-white'
                  : 'border-black/10 text-muted hover:border-brand hover:text-brand'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {saveFailed && (
        <p className="mt-3 text-xs text-amber-700">
          {t("Switched for now, but we couldn't save it to your profile — it may not stick next time.")}
        </p>
      )}
    </Card>
  );
}
