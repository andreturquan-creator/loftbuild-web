import {
  CheckCheck,
  Clock,
  Flame,
  Globe,
  Mail,
  Megaphone,
  MessageCircle,
  MessageSquare,
  MessagesSquare,
  PenLine,
  Send,
  Snowflake,
  Sun,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import type {
  BadgeProps,
} from '@/components/ui/badge';
import type {
  Channel,
  DeliveryState,
  Lead,
  LeadSource,
  LeadStatus,
  LeadWarmth,
  Qualification,
  BillingEntitlementReason,
  SubscriptionStatus,
} from '@/lib/api/types';

type BadgeVariant = NonNullable<BadgeProps['variant']>;

export interface WarmthMeta {
  readonly label: string;
  readonly hex: string;
  readonly badge: BadgeVariant;
  readonly description: string;
  readonly icon: LucideIcon;
}

/**
 * Warmth vocabulary and semantics.
 *
 * The backend exposes four levels (the brief mentioned three): `hot`, `warm`,
 * `cool` and `cold`. Cold is rendered as a muted slate so it recedes without
 * disappearing from triage.
 */
export const WARMTH_META: Readonly<Record<LeadWarmth, WarmthMeta>> = Object.freeze({
  hot: {
    label: 'Hot',
    hex: '#10B981',
    badge: 'hot',
    description: 'High intent — contact within minutes.',
    icon: Flame,
  },
  warm: {
    label: 'Warm',
    hex: '#F59E0B',
    badge: 'warm',
    description: 'Qualified interest — follow up within the hour.',
    icon: Sun,
  },
  cool: {
    label: 'Cool',
    hex: '#64748B',
    badge: 'cool',
    description: 'Early research — nurture with a sequence.',
    icon: Snowflake,
  },
  cold: {
    label: 'Cold',
    hex: '#475569',
    badge: 'cold',
    description: 'Low fit or missing intent signals.',
    icon: Snowflake,
  },
});

export const WARMTH_ORDER: readonly LeadWarmth[] = ['hot', 'warm', 'cool', 'cold'];

export interface LeadStatusMeta {
  readonly label: string;
  readonly description: string;
  readonly hex: string;
  readonly badge: BadgeVariant;
}

export const LEAD_STATUS_META: Readonly<Record<LeadStatus, LeadStatusMeta>> = Object.freeze({
  new: {
    label: 'New',
    description: 'Captured from an ad or form, not yet worked.',
    hex: '#4F75FF',
    badge: 'primary',
  },
  contact_attempted: {
    label: 'Contacted',
    description: 'A message or call has been attempted.',
    hex: '#38BDF8',
    badge: 'primary',
  },
  qualified: {
    label: 'Qualified',
    description: 'Budget, timeline and property fit confirmed.',
    hex: '#F59E0B',
    badge: 'warm',
  },
  unqualified: {
    label: 'Unqualified',
    description: 'Outside the service area or budget.',
    hex: '#64748B',
    badge: 'cool',
  },
  converted: {
    label: 'Converted',
    description: 'Survey booked or job won.',
    hex: '#10B981',
    badge: 'success',
  },
  archived: {
    label: 'Archived',
    description: 'Closed without conversion.',
    hex: '#475569',
    badge: 'muted',
  },
});

export const LEAD_STATUS_ORDER: readonly LeadStatus[] = [
  'new',
  'contact_attempted',
  'qualified',
  'unqualified',
  'converted',
  'archived',
];

export const CHANNEL_META: Readonly<
  Record<Channel, { readonly label: string; readonly icon: LucideIcon; readonly hex: string }>
> = Object.freeze({
  email: { label: 'Email', icon: Mail, hex: '#4F75FF' },
  sms: { label: 'SMS', icon: MessageSquare, hex: '#10B981' },
  whatsapp: { label: 'WhatsApp', icon: MessageCircle, hex: '#22C55E' },
});

export const DELIVERY_META: Readonly<
  Record<DeliveryState, { readonly label: string; readonly icon: LucideIcon; readonly badge: BadgeVariant }>
> = Object.freeze({
  queued: { label: 'Queued', icon: Clock, badge: 'muted' },
  sent: { label: 'Sent', icon: Send, badge: 'primary' },
  delivered: { label: 'Delivered', icon: CheckCheck, badge: 'success' },
  replied: { label: 'Replied', icon: MessagesSquare, badge: 'warm' },
  failed: { label: 'Failed', icon: TriangleAlert, badge: 'destructive' },
});

export const DELIVERY_ORDER: readonly DeliveryState[] = [
  'queued',
  'sent',
  'delivered',
  'replied',
  'failed',
];

export const SOURCE_META: Readonly<
  Record<LeadSource, { readonly label: string; readonly icon: LucideIcon }>
> = Object.freeze({
  facebook: { label: 'Facebook Ads', icon: Megaphone },
  website: { label: 'Website', icon: Globe },
  manual: { label: 'Manual', icon: PenLine },
});

export const QUALIFICATION_META: Readonly<
  Record<Qualification, { readonly label: string; readonly badge: BadgeVariant }>
> = Object.freeze({
  qualified: { label: 'Qualified', badge: 'success' },
  nurture: { label: 'Nurture', badge: 'warm' },
  disqualified: { label: 'Disqualified', badge: 'muted' },
});

export const SUBSCRIPTION_META: Readonly<
  Record<SubscriptionStatus, { readonly label: string; readonly badge: BadgeVariant }>
> = Object.freeze({
  trialing: { label: 'Trialing', badge: 'primary' },
  active: { label: 'Active', badge: 'success' },
  past_due: { label: 'Past due', badge: 'destructive' },
  canceled: { label: 'Canceled', badge: 'muted' },
  incomplete: { label: 'Incomplete', badge: 'warning' },
  unpaid: { label: 'Unpaid', badge: 'destructive' },
});

export const ENTITLEMENT_REASON_LABELS: Readonly<Record<BillingEntitlementReason, string>> =
  Object.freeze({
    tenant_unknown: 'Workspace not found',
    tenant_inactive: 'Workspace suspended or closed',
    no_subscription: 'No subscription on this workspace',
    trialing: 'Trialing',
    active: 'Active subscription',
    past_due: 'Payment past due',
    canceled: 'Subscription canceled',
    incomplete: 'Checkout incomplete',
    unpaid: 'Invoice unpaid',
  });

export const SEQUENCE_STATUS_BADGE: Readonly<Record<string, BadgeVariant>> = Object.freeze({
  draft: 'muted',
  active: 'success',
  paused: 'warning',
  archived: 'outline',
});

export const TEMPLATE_STATUS_BADGE: Readonly<Record<string, BadgeVariant>> = Object.freeze({
  draft: 'muted',
  active: 'success',
  archived: 'outline',
});

export const PROPERTY_TYPE_LABELS: Readonly<Record<string, string>> = Object.freeze({
  detached: 'Detached',
  semi_detached: 'Semi-detached',
  terraced: 'Terraced',
  bungalow: 'Bungalow',
  flat: 'Flat',
  other: 'Other',
});

export const TIMELINE_LABELS: Readonly<Record<string, string>> = Object.freeze({
  immediate: 'Immediate',
  within_3_months: 'Within 3 months',
  within_6_months: 'Within 6 months',
  within_12_months: 'Within 12 months',
  beyond_12_months: 'Beyond 12 months',
  unknown: 'Unknown',
});

export function propertyTypeLabel(value: string | null): string {
  if (value === null || value.length === 0) {
    return '—';
  }
  return PROPERTY_TYPE_LABELS[value] ?? value.replace(/_/g, ' ');
}

export function timelineLabel(value: string | null): string {
  if (value === null || value.length === 0) {
    return '—';
  }
  return TIMELINE_LABELS[value] ?? value.replace(/_/g, ' ');
}

const LOFT_STYLE_PATTERNS: readonly { readonly pattern: RegExp; readonly label: string }[] =
  Object.freeze([
    { pattern: /hip[\s-]?to[\s-]?gable/i, label: 'Hip-to-gable' },
    { pattern: /mansard/i, label: 'Mansard' },
    { pattern: /roof\s?light|skylight/i, label: 'Rooflight' },
    { pattern: /dormer/i, label: 'Rear dormer' },
  ]);

/**
 * The lead record has no conversion-type field, but homeowners frequently name
 * one in their own message. Surfacing an explicitly mentioned style is useful
 * to a surveyor and avoids inferring anything the enquiry did not say.
 */
export function detectLoftStyle(message: string | null | undefined): string | null {
  if (message === null || message === undefined || message.length === 0) {
    return null;
  }
  for (const entry of LOFT_STYLE_PATTERNS) {
    if (entry.pattern.test(message)) {
      return entry.label;
    }
  }
  return null;
}

export function leadDisplayName(lead: Pick<Lead, 'fullName' | 'email' | 'phone'>): string {
  return lead.fullName ?? lead.email ?? lead.phone ?? 'Unnamed enquiry';
}

export function leadInitials(lead: Pick<Lead, 'fullName'>): string {
  const name = lead.fullName?.trim();
  if (name === undefined || name.length === 0) {
    return 'LB';
  }
  const parts = name.split(/\s+/);
  const first = parts[0]?.charAt(0) ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.charAt(0) ?? '') : '';
  return `${first}${last}`.toUpperCase();
}

export const CAMPAIGN_STATUS_BADGE: Readonly<Record<string, BadgeVariant>> = Object.freeze({
  active: 'success',
  paused: 'warning',
  archived: 'outline',
  completed: 'primary',
  unknown: 'muted',
});

export const AD_ACCOUNT_STATUS_BADGE: Readonly<Record<string, BadgeVariant>> = Object.freeze({
  active: 'success',
  revoked: 'destructive',
  expired: 'warning',
});

export const INVOICE_STATUS_BADGE: Readonly<Record<string, BadgeVariant>> = Object.freeze({
  draft: 'muted',
  open: 'primary',
  paid: 'success',
  uncollectible: 'destructive',
  void: 'outline',
});

