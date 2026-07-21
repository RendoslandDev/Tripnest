import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Conversation, Notification } from '../../types';
import { getNotifications, markAllNotificationsRead } from '../../api/notifications';
import { getConversations } from '../../api/messages';
import Avatar from '../ui/Avatar';
import { Skeleton, SkeletonText } from '../ui/Loading';
import { BellIcon, MailIcon } from './icons';

/**
 * Bell and Messages dropdowns.
 *
 * Both icons used to navigate away, which is the wrong trade for a glance: you lose your
 * place to answer "anything new?", then have to navigate back. A panel answers it in place
 * and still offers the full page for anything more.
 *
 * Data loads on FIRST OPEN, not on mount — the top bar renders on every page in the app, and
 * eagerly fetching notifications plus conversations on every route change would be a lot of
 * traffic for a panel most people never open. Once loaded it's kept, and refreshed on reopen.
 */

const PANEL =
  'absolute right-0 z-40 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl';

/** Shared open/close behaviour: outside click, Escape, and a lazy first load. */
function useDropdown<T>(load: () => Promise<T>) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;

    // Wrapped in an async function (rather than setting state straight in the effect body)
    // so the state updates happen in a callback, matching the project's useAsync hook.
    async function run() {
      setLoading(true);
      setFailed(false);
      try {
        const d = await load();
        if (active) setData(d);
      } catch {
        if (active) setFailed(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    void run();

    const onPointerDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      active = false;
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
    // `load` is a stable module-level import at every call site, so this doesn't re-fire.
  }, [open, load]);

  return { open, setOpen, data, loading, failed, ref };
}

function IconTrigger({
  label, onClick, expanded, count, children,
}: {
  label: string;
  onClick: () => void;
  expanded: boolean;
  count?: number;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={count ? `${label}, ${count} unread` : label}
      aria-haspopup="menu"
      aria-expanded={expanded}
      className="relative flex h-10 w-10 items-center justify-center rounded-full border border-gray-100 bg-white/80 text-ink backdrop-blur-sm transition-all duration-300 hover:bg-brand-50 hover:text-brand"
    >
      {children}
      {/* An unread count belongs on the icon, not hidden a page away. */}
      {count != null && count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
          {count > 9 ? '9+' : count}
        </span>
      )}
    </button>
  );
}

function PanelHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
      <p className="text-sm font-semibold text-ink">{title}</p>
      {action}
    </div>
  );
}

function PanelFooter({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="block w-full border-t border-gray-100 px-4 py-2.5 text-center text-sm font-semibold text-brand hover:bg-brand-50"
    >
      {label}
    </button>
  );
}

function LoadingRows() {
  return (
    <div className="space-y-3 p-4" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex gap-3">
          <Skeleton circle className="h-8 w-8 shrink-0" />
          <div className="min-w-0 flex-1"><SkeletonText lines={2} /></div>
        </div>
      ))}
    </div>
  );
}

// --- notifications -----------------------------------------------------------

export function NotificationsMenu({ to }: { to: string }) {
  const navigate = useNavigate();
  const { open, setOpen, data, loading, failed, ref } = useDropdown<Notification[]>(getNotifications);
  const [cleared, setCleared] = useState(false);

  const items = data ?? [];
  const unread = cleared ? 0 : items.filter((n) => !n.read).length;

  async function markAll() {
    setCleared(true); // optimistic: the badge should clear the instant you ask
    try { await markAllNotificationsRead(); } catch { setCleared(false); }
  }

  return (
    <div className="relative" ref={ref}>
      <IconTrigger label="Notifications" onClick={() => setOpen((o) => !o)} expanded={open} count={unread}>
        <BellIcon size={18} />
      </IconTrigger>

      {open && (
        <div role="menu" className={PANEL}>
          <PanelHeader
            title="Notifications"
            action={
              unread > 0 ? (
                <button onClick={() => void markAll()} className="text-xs font-semibold text-brand hover:underline">
                  Mark all read
                </button>
              ) : undefined
            }
          />

          {loading && items.length === 0 ? (
            <LoadingRows />
          ) : failed ? (
            <p className="px-4 py-6 text-center text-sm text-muted">Couldn't load notifications.</p>
          ) : items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted">You're all caught up.</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {items.slice(0, 6).map((n) => (
                <li key={n.id}>
                  <button
                    onClick={() => { setOpen(false); navigate(to); }}
                    className="flex w-full gap-3 px-4 py-3 text-left hover:bg-gray-50"
                  >
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        !n.read && !cleared ? 'bg-brand' : 'bg-transparent'
                      }`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">{n.title}</span>
                      <span className="line-clamp-2 block text-xs text-muted">{n.body}</span>
                      <span className="mt-0.5 block text-[11px] text-muted">{n.time}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <PanelFooter label="View all notifications" onClick={() => { setOpen(false); navigate(to); }} />
        </div>
      )}
    </div>
  );
}

// --- messages ----------------------------------------------------------------

export function MessagesMenu({ to }: { to: string }) {
  const navigate = useNavigate();
  const { open, setOpen, data, loading, failed, ref } = useDropdown<Conversation[]>(getConversations);

  const items = data ?? [];
  const unread = items.reduce((sum, c) => sum + (c.unread ?? 0), 0);

  return (
    <div className="relative" ref={ref}>
      <IconTrigger label="Messages" onClick={() => setOpen((o) => !o)} expanded={open} count={unread}>
        <MailIcon size={18} />
      </IconTrigger>

      {open && (
        <div role="menu" className={PANEL}>
          <PanelHeader title="Messages" />

          {loading && items.length === 0 ? (
            <LoadingRows />
          ) : failed ? (
            <p className="px-4 py-6 text-center text-sm text-muted">Couldn't load messages.</p>
          ) : items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted">No conversations yet.</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {items.slice(0, 6).map((c) => (
                <li key={c.id}>
                  <button
                    onClick={() => { setOpen(false); navigate(`${to}/${c.id}`); }}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50"
                  >
                    <Avatar name={c.name} size={36} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-medium text-ink">{c.name}</span>
                        <span className="shrink-0 text-[11px] text-muted">{c.time}</span>
                      </span>
                      <span className="truncate block text-xs text-muted">
                        {c.lastMessage || 'No messages yet'}
                      </span>
                    </span>
                    {c.unread > 0 && (
                      <span className="ml-1 flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-brand px-1.5 text-[10px] font-bold text-white">
                        {c.unread}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <PanelFooter label="Open Messages" onClick={() => { setOpen(false); navigate(to); }} />
        </div>
      )}
    </div>
  );
}
