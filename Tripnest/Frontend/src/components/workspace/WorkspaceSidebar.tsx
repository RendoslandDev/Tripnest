import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { HexIcon } from '../tenant/icons';
import { useSession } from '../../store/authStore';
import { useT } from '../../lib/i18n';
import Avatar from '../ui/Avatar';
import { avatarSrc } from '../../lib/profilePhoto';
import { assetUrl } from '../../api/client';

export interface WorkspaceNavItem {
  label: string;
  path: string;
  icon: ReactNode;
  badge?: number;
  /** Match the route exactly (used for the index route). */
  end?: boolean;
}

export interface WorkspaceNavGroup {
  heading?: string;
  items: WorkspaceNavItem[];
}

interface WorkspaceSidebarProps {
  nav: WorkspaceNavGroup[];
  /** Shown under the user's name in the footer card, e.g. "Landlord". */
  roleLabel: string;
  /** Where the footer profile card links to. */
  accountPath: string;
  open: boolean;
  onClose: () => void;
  /**
   * Collapse to an icon rail on large screens. This used to remove the sidebar entirely
   * (`lg:hidden`), so collapsing it cost you every navigation link and left no way back
   * except finding the hamburger again. A rail keeps every destination one click away.
   */
  desktopHidden?: boolean;
}

const baseItem =
  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm no-underline transition-all';
const inactiveItem = 'font-medium text-gray-500 hover:bg-black/5 hover:text-ink';
const activeItem = 'bg-white font-semibold text-ink shadow-[0_1px_4px_rgba(0,0,0,0.08)] ring-1 ring-black/[0.04]';

/** Landlord-style workspace sidebar, shared by every role dashboard. */
export default function WorkspaceSidebar({
  nav, roleLabel, accountPath, open, onClose, desktopHidden = false,
}: WorkspaceSidebarProps) {
  const session = useSession();
  const t = useT();
  const name = session?.name ?? t('Guest');

  // Rail mode is desktop-only: on mobile the drawer keeps full labels, since a drawer you
  // deliberately opened should not then make you guess at icons.
  const rail = desktopHidden;

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          onClick={onClose}
          aria-hidden
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-[260px] min-w-[260px] flex-col overflow-y-auto bg-[#f7f7f5] py-6 transition-all lg:z-auto ${
          open ? 'translate-x-0' : '-translate-x-full'
        } ${
          rail
            ? 'px-2 lg:sticky lg:top-0 lg:w-[76px] lg:min-w-[76px] lg:translate-x-0'
            : 'px-4 lg:sticky lg:top-0 lg:translate-x-0'
        }`}
      >
        <div className={`mb-8 flex items-center gap-2 ${rail ? 'px-2 lg:justify-center lg:px-0' : 'px-2'}`}>
          <HexIcon size={24} className="shrink-0 text-ink" />
          <p className={`text-xl font-bold tracking-tight text-ink ${rail ? 'lg:hidden' : ''}`}>
            TripNest
          </p>
        </div>

        <nav className="flex flex-col">
          {nav.map((group, gi) => (
            <div key={gi} className={gi > 0 ? 'mt-4 border-t border-gray-200 pt-4' : ''}>
              <div className="flex flex-col gap-0.5">
                {group.items.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.end}
                    onClick={onClose}
                    // In rail mode the label is the only thing identifying an icon, so it has
                    // to stay reachable — by hover tooltip and by assistive tech.
                    title={rail ? t(item.label) : undefined}
                    aria-label={rail ? t(item.label) : undefined}
                    className={({ isActive }) =>
                      `${baseItem} ${isActive ? activeItem : inactiveItem} ${
                        rail ? 'lg:justify-center lg:gap-0 lg:px-0' : ''
                      }`
                    }
                  >
                    <span className="relative flex shrink-0 items-center justify-center">
                      {item.icon}
                      {/* Collapsed there is no room for the count pill, so show a dot —
                          an unread badge should never vanish just because the rail is narrow. */}
                      {item.badge != null && rail && (
                        <span className="absolute -right-1.5 -top-1.5 hidden h-2 w-2 rounded-full bg-ink lg:block" />
                      )}
                    </span>
                    <span className={`flex-1 ${rail ? 'lg:hidden' : ''}`}>{t(item.label)}</span>
                    {item.badge != null && (
                      <span
                        className={`rounded-full bg-ink px-2 py-0.5 text-[11px] font-semibold text-white ${
                          rail ? 'lg:hidden' : ''
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <NavLink
          to={accountPath}
          onClick={onClose}
          title={rail ? name : undefined}
          className={`mt-auto flex w-full items-center gap-3 rounded-xl py-2.5 text-left no-underline transition-colors hover:bg-black/5 ${
            rail ? 'px-2 lg:justify-center lg:px-0' : 'px-2'
          }`}
        >
          <Avatar name={name} src={avatarSrc(session?.userId, session?.photoPath, assetUrl)} size={36} />
          <span className={`min-w-0 flex-1 ${rail ? 'lg:hidden' : ''}`}>
            <span className="block truncate text-sm font-semibold text-ink">{name}</span>
            <span className="block text-xs text-muted">{t(roleLabel)}</span>
          </span>
        </NavLink>
      </aside>
    </>
  );
}
