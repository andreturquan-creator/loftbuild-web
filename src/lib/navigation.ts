import {
  CreditCard,
  LayoutDashboard,
  Megaphone,
  Send,
  Settings2,
  SquareKanban,
  type LucideIcon,
} from 'lucide-react';
import { PERMISSIONS, type Permission } from '@/lib/api/types';

export interface NavItem {
  readonly href: string;
  readonly label: string;
  readonly description: string;
  readonly icon: LucideIcon;
  readonly permission: Permission;
  readonly badgeKey?: 'newLeads' | 'unreadReplies';
}

export interface NavSection {
  readonly label: string;
  readonly items: readonly NavItem[];
}

/**
 * Role-aware navigation. Items are filtered by the same permission matrix the
 * gateway enforces, so an operator never sees a billing link that would 403.
 */
export const NAV_SECTIONS: readonly NavSection[] = [
  {
    label: 'Overview',
    items: [
      {
        href: '/dashboard',
        label: 'Command center',
        description: 'Hot leads, speed-to-lead and ad spend at a glance',
        icon: LayoutDashboard,
        permission: PERMISSIONS.discoveryRead,
      },
    ],
  },
  {
    label: 'Acquisition',
    items: [
      {
        href: '/dashboard/leads',
        label: 'Lead pipeline',
        description: 'Scored enquiries from every ad channel',
        icon: SquareKanban,
        permission: PERMISSIONS.discoveryRead,
        badgeKey: 'newLeads',
      },
      {
        href: '/dashboard/outreach',
        label: 'Outreach',
        description: 'Cadences, templates and delivery activity',
        icon: Send,
        permission: PERMISSIONS.outreachRead,
        badgeKey: 'unreadReplies',
      },
      {
        href: '/dashboard/discovery',
        label: 'Ad performance',
        description: 'Facebook accounts, campaigns and cost per lead',
        icon: Megaphone,
        permission: PERMISSIONS.discoveryRead,
      },
    ],
  },
  {
    label: 'Workspace',
    items: [
      {
        href: '/dashboard/settings',
        label: 'Workspace settings',
        description: 'Organization, verification and team access',
        icon: Settings2,
        permission: PERMISSIONS.tenantRead,
      },
      {
        href: '/dashboard/billing',
        label: 'Billing & plan',
        description: 'Subscription, invoices and seats',
        icon: CreditCard,
        permission: PERMISSIONS.billingRead,
      },
    ],
  },
];

export interface PageMeta {
  readonly title: string;
  readonly description: string;
  readonly permission: Permission;
}

/**
 * The command center lives at `/dashboard`, which is a prefix of every other
 * dashboard route. A plain `startsWith` would light up both it and the current
 * page, so the root match is exact-only.
 */
export function matchesPath(pathname: string, href: string): boolean {
  if (pathname === href) {
    return true;
  }
  return href !== '/dashboard' && pathname.startsWith(`${href}/`);
}

export const PAGE_META: Readonly<Record<string, PageMeta>> = Object.freeze({
  '/dashboard': {
    title: 'Command center',
    description: 'The operating picture: hot leads, first-reply speed and ad spend.',
    permission: PERMISSIONS.discoveryRead,
  },
  '/dashboard/leads': {
    title: 'Lead pipeline',
    description: 'Every scored enquiry, from first touch to booked survey.',
    permission: PERMISSIONS.discoveryRead,
  },
  '/dashboard/outreach': {
    title: 'Outreach',
    description: 'Multi-touch cadences, message templates and live delivery state.',
    permission: PERMISSIONS.outreachRead,
  },
  '/dashboard/discovery': {
    title: 'Ad performance',
    description: 'Facebook ad accounts, campaign delivery and cost per lead.',
    permission: PERMISSIONS.discoveryRead,
  },
  '/dashboard/settings': {
    title: 'Workspace settings',
    description: 'Organization profile, verification, team access and tenant context.',
    permission: PERMISSIONS.tenantRead,
  },
  '/dashboard/billing': {
    title: 'Billing & plan',
    description: 'Subscription, entitlement, invoices and seat allocation.',
    permission: PERMISSIONS.billingRead,
  },
});
