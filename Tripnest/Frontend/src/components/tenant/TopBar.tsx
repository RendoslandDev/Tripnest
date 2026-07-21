import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MenuIcon, XIcon, LogOutIcon, UserIcon,
} from './icons';
import { MessagesMenu, NotificationsMenu } from './TopBarMenus';
import { signOut, useSession } from '../../store/authStore';
import { messagesPathForRole, notificationsPathForRole, profilePathForRole } from '../../lib/roleHome';
import { avatarSrc } from '../../lib/profilePhoto';
import { assetUrl } from '../../api/client';
import Avatar from '../ui/Avatar';

interface TopBarProps {
  onMenu: () => void;
  sidebarOpen?: boolean;
}

export default function TopBar({ onMenu, sidebarOpen = false }: TopBarProps) {
  const navigate = useNavigate();
  const session = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // The avatar is the only account affordance on every page, so it opens a menu rather than
  // navigating — sign out has to be reachable from somewhere, and it previously wasn't.
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const go = (path: string) => { setMenuOpen(false); navigate(path); };

  return (
    <div className="sticky top-3 z-30  sm:px-6">
    <header className="mx-auto flex max-w-lg items-center gap-3 rounded-full border border-gray-400 bg-white/85 px-4 py-3 backdrop-blur-xl shadow-[0_16px_40px_-16px_rgba(8,6,13,.35)]">

      <button
  onClick={onMenu}
  aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
  aria-expanded={sidebarOpen}
  className="
    flex h-10 w-10 shrink-0 items-center justify-center
    rounded-full
    bg-brand text-white
    transition-all duration-300
    hover:scale-105
    hover:bg-brand/90
  "
>
  {sidebarOpen ? <XIcon size={22} /> : <MenuIcon size={22} />}
</button>

      <div className="ml-auto flex items-center gap-2 sm:gap-2.5">
        {session ? (
          <>
            {/* Both open a preview panel rather than navigating — "anything new?" shouldn't
                cost you your place on the page. Paths stay role-aware so the full-page links
                keep a workspace user inside their own shell. */}
            <NotificationsMenu to={notificationsPathForRole(session.role)} />
            <MessagesMenu to={messagesPathForRole(session.role)} />

            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((o) => !o)}
                aria-label="Account menu"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="
                    overflow-hidden rounded-full
                    ring-2 ring-transparent
                    transition-all duration-300
                    hover:ring-brand-100
                "
              >
                {/* Server path first (works on every device), local cache for instant
                    post-upload feedback. `src` used to be omitted entirely, which is why
                    this showed initials forever. */}
                <Avatar
                  name={session.name}
                  src={avatarSrc(session.userId, session.photoPath, assetUrl)}
                  size={40}
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 z-40 mt-2 w-56 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl"
                >
                  <div className="border-b border-gray-100 px-4 py-3">
                    <p className="truncate text-sm font-semibold text-ink">{session.name}</p>
                    <p className="truncate text-xs text-muted">{session.email}</p>
                    {session.tripNestId && (
                      <p className="mt-1 truncate font-mono text-[11px] text-brand">{session.tripNestId}</p>
                    )}
                  </div>
                  <button
                    role="menuitem"
                    onClick={() => go(profilePathForRole(session.role))}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-ink hover:bg-gray-50"
                  >
                    <UserIcon size={16} /> Account
                  </button>
                  <button
                    role="menuitem"
                    onClick={() => { setMenuOpen(false); signOut(); navigate('/welcome'); }}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-rose-600 hover:bg-rose-50"
                  >
                    <LogOutIcon size={16} /> Sign out
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <button
            onClick={() => navigate('/welcome')}
            className="
                rounded-full
                bg-ink
                px-5 py-2.5
                text-sm font-semibold
                text-white
                transition-all duration-300
                hover:bg-ink/90
                hover:scale-[1.02]
            "
        >
        Sign in
        </button>
        )}
      </div>
    </header>
    </div>
  );
}
