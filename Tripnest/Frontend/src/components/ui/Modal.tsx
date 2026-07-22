import { useEffect } from 'react';
import { createPortal } from 'react-dom';

/**
 * A modal dialog. Portaled to <body> and drawn above everything.
 *
 * Fixes the issues the ad-hoc modals had:
 *  - **Background scroll lock.** Without it, scrolling inside a tall form also scrolled the page
 *    behind it, so the modal appeared to slide over a moving dashboard — the "overlap".
 *  - **One scroll container.** The old markup made both the backdrop AND the card scrollable, so
 *    a long form fought itself and could open already scrolled past its own header.
 *  - **Escape and backdrop-click to close**, which people expect and neither had reliably.
 */
export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  labelledBy = 'modal-title',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  labelledBy?: string;
}) {
  // Lock the page behind the modal for as long as it's open.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    // The backdrop is the ONLY scroll container. Clicking it (but not the panel) closes.
    <div
      className="fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/50 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="my-8 w-full max-w-xl rounded-2xl border border-gray-200 bg-white shadow-2xl">
        {/* Sticky header so the title and close button stay reachable through a long form. */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 rounded-t-2xl border-b border-gray-100 bg-white px-6 py-4">
          <div>
            <h2 id={labelledBy} className="text-xl font-bold text-ink">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-1 rounded-lg px-2 py-1 text-xl leading-none text-muted transition-colors hover:bg-gray-100 hover:text-ink"
          >
            ×
          </button>
        </div>
        <div className="px-6 pb-6 pt-4">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
