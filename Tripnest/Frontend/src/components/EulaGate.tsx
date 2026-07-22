import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { EULA_SECTIONS, EULA_VERSION, EULA_EFFECTIVE } from '../lib/eula';
import { acceptEula } from '../api/profile';
import { updateSession, useSession } from '../store/authStore';
import Button from './ui/Button';
import { CheckIcon, ShieldIcon } from './tenant/icons';

/**
 * The EULA acceptance experience, shown once per version to a signed-in user.
 *
 * Design intent — make a legal document something a person will actually read:
 *  - **Scroll-gated.** The accept control stays locked until you reach the end, so you can't
 *    blind-accept. A live progress bar shows how far you've gone, which turns "a wall of text"
 *    into "a thing with an end in sight".
 *  - **Plain-language beside the law.** Every section has an "In short" line, so you always know
 *    what a clause means before deciding to read the formal version.
 *  - **A clickable section rail** so you can jump around and see what you've covered.
 *
 * Acceptance is recorded server-side (the audit trail) AND mirrored on the session, so the gate
 * doesn't reappear on the next navigation. A failure to record leaves the gate up rather than
 * letting someone through unrecorded.
 */
export default function EulaGate() {
  const session = useSession();
  const scrollRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const [progress, setProgress] = useState(0);
  const [reachedEnd, setReachedEnd] = useState(false);
  const [activeId, setActiveId] = useState(EULA_SECTIONS[0].id);
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Show only to a signed-in user who hasn't accepted the CURRENT version.
  const needed = useMemo(
    () => !!session && session.eulaAcceptedVersion !== EULA_VERSION,
    [session],
  );

  // Lock the page behind the gate.
  useEffect(() => {
    if (!needed) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [needed]);

  function onScroll() {
    const el = scrollRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    const ratio = max <= 0 ? 1 : el.scrollTop / max;
    setProgress(Math.min(1, ratio));
    // A small tolerance so it unlocks a hair before the exact bottom pixel.
    if (ratio >= 0.98) setReachedEnd(true);

    // Highlight the section currently under the top of the viewport.
    const top = el.scrollTop + 96;
    let current = EULA_SECTIONS[0].id;
    for (const s of EULA_SECTIONS) {
      const node = sectionRefs.current[s.id];
      if (node && node.offsetTop <= top) current = s.id;
    }
    setActiveId(current);
  }

  function jumpTo(id: string) {
    sectionRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function accept() {
    setSaving(true);
    setError(null);
    try {
      await acceptEula(EULA_VERSION);
      // Mirror on the session so the gate closes and stays closed this session.
      updateSession({ eulaAcceptedVersion: EULA_VERSION });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not record your acceptance. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  if (!needed) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="eula-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header + live progress */}
        <div className="border-b border-gray-100 px-6 pt-5 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand">
              <ShieldIcon size={18} />
            </span>
            <div>
              <h2 id="eula-title" className="text-lg font-bold text-ink">Terms of Use</h2>
              <p className="text-xs text-muted">Effective {EULA_EFFECTIVE} · version {EULA_VERSION}</p>
            </div>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full rounded-full bg-brand transition-[width] duration-150"
              style={{ width: `${Math.round(progress * 100)}%` }}
              role="progressbar"
              aria-valuenow={Math.round(progress * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Reading progress"
            />
          </div>
        </div>

        <div className="flex min-h-0 flex-1">
          {/* Section rail — jump + progress-at-a-glance. Hidden on small screens. */}
          <nav className="hidden w-56 shrink-0 overflow-y-auto border-r border-gray-100 p-3 sm:block">
            <ol className="space-y-0.5">
              {EULA_SECTIONS.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => jumpTo(s.id)}
                    className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                      activeId === s.id ? 'bg-brand-50 font-semibold text-brand' : 'text-muted hover:bg-gray-50'
                    }`}
                  >
                    <span className="line-clamp-1">{s.title}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>

          {/* The document */}
          <div ref={scrollRef} onScroll={onScroll} className="min-w-0 flex-1 overflow-y-auto px-6 py-5">
            <p className="mb-5 rounded-xl bg-brand-50/60 p-4 text-sm text-ink">
              Please read these terms. Each section has a plain-language summary in green — that’s the
              gist, but the full text is what you’re agreeing to. Scroll to the end to continue.
            </p>

            {EULA_SECTIONS.map((s) => (
              <section
                key={s.id}
                ref={(node) => { sectionRefs.current[s.id] = node; }}
                className="mb-7 scroll-mt-4"
              >
                <h3 className="text-base font-bold text-ink">{s.title}</h3>
                <p className="mt-1.5 flex gap-2 rounded-lg border-l-2 border-brand bg-brand-50/50 px-3 py-2 text-sm text-brand">
                  <span className="font-semibold">In short:</span>
                  <span>{s.inShort}</span>
                </p>
                <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted">
                  {s.body.map((para, i) => <p key={i}>{para}</p>)}
                </div>
              </section>
            ))}

            <div className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-muted">
              You’ve reached the end of the terms.
            </div>
          </div>
        </div>

        {/* Accept — gated on reaching the end */}
        <div className="border-t border-gray-100 px-6 py-4">
          {!reachedEnd ? (
            <p className="text-center text-xs text-muted">Scroll to the end of the terms to continue.</p>
          ) : (
            <label className="mb-3 flex cursor-pointer items-start gap-2.5 text-sm text-ink">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => setChecked(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-gray-300 text-brand focus:ring-brand"
              />
              <span>
                I have read and agree to the TripNest Terms of Use
                {session?.name ? ` as ${session.name}` : ''}.
              </span>
            </label>
          )}

          {error && <p role="alert" className="mb-2 text-sm text-rose-600">{error}</p>}

          <div className="flex justify-end">
            <Button onClick={() => void accept()} disabled={!reachedEnd || !checked || saving}>
              {saving ? 'Recording…' : (
                <span className="flex items-center gap-1.5"><CheckIcon size={16} /> Agree & continue</span>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
