import type { ReactNode } from 'react';
import {
  HomeIcon, SearchIcon, HeartIcon, CalendarIcon, MessageIcon, FileIcon, CardIcon,
  BellIcon, UsersIcon, SparkleIcon, ToolIcon, UserCheckIcon, UserIcon, SettingsIcon, HelpIcon,
  MapPinIcon, GridIcon,
} from './icons';

export interface TenantNavItem {
  label: string;
  path: string;
  icon: ReactNode;
  badge?: number;
}

export interface TenantNavGroup {
  heading?: string;
  items: TenantNavItem[];
}

export const TENANT_NAV: TenantNavGroup[] = [
  {
    items: [
      { label: 'Home', path: '/', icon: <HomeIcon /> },
      { label: 'Dashboard', path: '/overview', icon: <GridIcon /> },
    ],
  },
  {
    // Grouped by intent so 8 mixed items become scannable clusters — the old flat "Main" list
    // mixed finding a place, managing a stay, and comms in one block.
    heading: 'Discover',
    items: [
      { label: 'Search Properties', path: '/search', icon: <SearchIcon /> },
      { label: 'Nearby', path: '/nearby', icon: <MapPinIcon /> },
      { label: 'Saved Listings', path: '/saved', icon: <HeartIcon /> },
    ],
  },
  {
    heading: 'My rentals',
    items: [
      { label: 'Bookings', path: '/bookings', icon: <CalendarIcon /> },
      { label: 'Agreements', path: '/agreements', icon: <FileIcon /> },
      { label: 'Payments', path: '/payments', icon: <CardIcon /> },
      { label: 'Maintenance', path: '/maintenance', icon: <ToolIcon /> },
    ],
  },
  {
    heading: 'Inbox',
    items: [
      { label: 'Messages', path: '/messages', icon: <MessageIcon /> },
      { label: 'Notifications', path: '/notifications', icon: <BellIcon /> },
    ],
  },
  {
    heading: 'Find people',
    items: [
      { label: 'Caretakers', path: '/caretakers', icon: <UsersIcon /> },
      { label: 'House Help', path: '/house-help', icon: <SparkleIcon /> },
      { label: 'Agents', path: '/agents', icon: <UserCheckIcon /> },
      { label: 'Roommates', path: '/roommates', icon: <UsersIcon /> },
    ],
  },
  {
    heading: 'Account',
    items: [
      { label: 'Profile', path: '/profile', icon: <UserIcon /> },
      { label: 'Settings', path: '/settings', icon: <SettingsIcon /> },
      { label: 'Help & Support', path: '/help', icon: <HelpIcon /> },
    ],
  },
];

/** Flat list of all tenant nav items, for route generation. */
export const TENANT_NAV_ITEMS: TenantNavItem[] = TENANT_NAV.flatMap((g) => g.items);

// Pages whose APIs are Tenant-role-only (personal dashboard, maintenance/mine).
// Routes gate them with RequireAuth role="tenant" and the sidebar hides them
// from other signed-in roles so nobody clicks into a redirect.
export const TENANT_ROLE_PATHS = new Set(['/overview', '/maintenance']);
