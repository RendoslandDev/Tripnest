import { NavLink } from 'react-router-dom';
import { TENANT_NAV, TENANT_ROLE_PATHS } from './navConfig';
import { HexIcon, ChevronDownIcon, GridIcon } from './icons';
import { useSession } from '../../store/authStore';
import { homeForRole, profilePathForRole } from '../../lib/roleHome';
import { getUnreadCountCached } from '../../api/notifications';
import { useAsync } from '../../hooks/useAsync';
import { useT } from '../../lib/i18n';
import { avatarSrc } from '../../lib/profilePhoto';
import { assetUrl } from '../../api/client';
import Avatar from '../ui/Avatar';
import Button from '../ui/Button';

interface TenantSidebarProps {
  open: boolean;
  onClose: () => void;
  /**
   * Collapse to an icon rail on large screens. This used to be `lg:hidden`, which removed the
   * whole sidebar — so collapsing it left the marketplace with no navigation at all. A rail keeps
   * every destination one click away.
   */
  desktopHidden?: boolean;
}

const baseItem =
  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium no-underline transition-colors';
const inactiveItem = 'text-gray-600 hover:bg-gray-100 hover:text-gray-900';
const activeItem = 'bg-brand-50 text-brand';

export default function TenantSidebar({ open, onClose, desktopHidden = false }: TenantSidebarProps) {
  const session = useSession();
  const t = useT();
  const name = session?.name ?? t('Guest');
  const rail = desktopHidden;

  // Non-tenant roles browsing the marketplace don't get the tenant-role-only
  // pages (their APIs 403 for them) — they get a link back to their workspace.
  const isOtherRole = session != null && session.role !== 'tenant';
  const nav = isOtherRole
    ? TENANT_NAV
        .map((g) => ({ ...g, items: g.items.filter((i) => !TENANT_ROLE_PATHS.has(i.path)) }))
        .filter((g) => g.items.length > 0)
    : TENANT_NAV;
  const roleLabel = session
    ? t(session.role.charAt(0).toUpperCase() + session.role.slice(1))
    : t('Browse as guest');

  // Live unread count for the Notifications badge (signed-in users only).
  const unread = useAsync(
    () => (session ? getUnreadCountCached(session.userId) : Promise.resolve(0)),
    [session?.userId],
  );
  const badgeFor = (path: string): number | undefined =>
    path === '/notifications' && unread.data ? unread.data : undefined;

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
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-[260px] min-w-[260px] flex-col overflow-y-auto border-r border-gray-200 bg-white py-6 transition-all lg:z-auto ${
          open ? 'translate-x-0' : '-translate-x-full'
        } ${
          rail
            ? 'px-2 lg:sticky lg:top-0 lg:w-[76px] lg:min-w-[76px] lg:translate-x-0'
            : 'px-4 lg:sticky lg:top-0 lg:translate-x-0'
        }`}
      >
        <div className={`mb-6 flex items-center gap-2.5 ${rail ? 'px-1 lg:justify-center' : 'px-2'}`}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand text-white">
            <HexIcon size={20} />
          </span>
          <div className={`leading-tight ${rail ? 'lg:hidden' : ''}`}>
            <p className="text-lg font-bold text-ink">TripNest</p>
            <p className="text-[11px] text-muted">Find | Stay | Thrive</p>
          </div>
        </div>

        <nav className="flex flex-col gap-1">
          {isOtherRole && (
            <NavLink
              to={homeForRole(session.role)}
              onClick={onClose}
              title={rail ? t('My workspace') : undefined}
              className={`${baseItem} ${inactiveItem} ${rail ? 'lg:justify-center lg:gap-0 lg:px-0' : ''}`}
            >
              <span className="flex shrink-0 items-center justify-center"><GridIcon /></span>
              <span className={`flex-1 ${rail ? 'lg:hidden' : ''}`}>{t('My workspace')}</span>
            </NavLink>
          )}
          {nav.map((group, gi) => (
            <div key={gi}>
              {group.heading && (
                // A heading is meaningless in a 76px rail; a divider keeps the grouping instead.
                rail ? (
                  <div className="mx-auto my-2 hidden h-px w-8 bg-gray-200 lg:block" />
                ) : (
                  <p className="px-3 pt-5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    {t(group.heading)}
                  </p>
                )
              )}
              {group.items.map((item) => {
                const badge = item.badge ?? badgeFor(item.path);
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/'}
                    onClick={onClose}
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
                      {/* No room for the pill in a rail — a dot keeps an unread badge visible. */}
                      {badge != null && rail && (
                        <span className="absolute -right-1.5 -top-1.5 hidden h-2 w-2 rounded-full bg-brand lg:block" />
                      )}
                    </span>
                    <span className={`flex-1 ${rail ? 'lg:hidden' : ''}`}>{t(item.label)}</span>
                    {badge != null && (
                      <span className={`rounded-full bg-brand px-2 py-0.5 text-[11px] font-semibold text-white ${rail ? 'lg:hidden' : ''}`}>
                        {badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {!session && !rail && (
          <div className="mt-6 rounded-xl bg-brand p-4 text-white">
            <p className="font-semibold">{t('Become a Host')}</p>
            <p className="mt-1 text-xs text-white/80">
              {t('Create a landlord account and start earning today!')}
            </p>
            <NavLink to="/welcome" onClick={onClose} className="no-underline">
              <Button className="mt-3 bg-white! text-brand! hover:bg-white/90!" size="sm">
                {t('Get Started')}
              </Button>
            </NavLink>
          </div>
        )}

        <NavLink
          to={session ? profilePathForRole(session.role) : '/welcome'}
          onClick={onClose}
          title={rail ? name : undefined}
          className={`mt-4 flex w-full items-center gap-3 rounded-xl border border-gray-200 py-2.5 text-left no-underline ${
            rail ? 'px-2 lg:justify-center lg:border-0 lg:px-0' : 'px-3'
          }`}
        >
          <Avatar name={name} src={avatarSrc(session?.userId, session?.photoPath, assetUrl)} size={36} />
          <span className={`min-w-0 flex-1 ${rail ? 'lg:hidden' : ''}`}>
            <span className="block truncate text-sm font-semibold text-ink">{session ? name : t('Sign in')}</span>
            <span className="block text-xs text-muted">{roleLabel}</span>
          </span>
          <ChevronDownIcon size={16} className={`text-muted ${rail ? 'lg:hidden' : ''}`} />
        </NavLink>
      </aside>
    </>
  );
}
