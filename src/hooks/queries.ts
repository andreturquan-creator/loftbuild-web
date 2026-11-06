'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/browser';
import type {
  AdAccount,
  Campaign,
  Invoice,
  Lead,
  LeadEvaluation,
  MessageTemplate,
  OutboundMessage,
  Sequence,
  TenantBilling,
} from '@/lib/api/types';
import { useSession } from '@/providers/session-provider';

/**
 * Query keys are tenant-scoped so a future multi-tenant session can never read
 * another workspace's cached rows.
 */
export const queryKeys = {
  leads: (tenantId: string) => ['leads', tenantId] as const,
  messages: (tenantId: string, leadId?: string) =>
    leadId === undefined ? (['messages', tenantId] as const) : (['messages', tenantId, leadId] as const),
  templates: (tenantId: string) => ['templates', tenantId] as const,
  sequences: (tenantId: string) => ['sequences', tenantId] as const,
  evaluations: (tenantId: string) => ['evaluations', tenantId] as const,
  adAccounts: (tenantId: string) => ['ad-accounts', tenantId] as const,
  campaigns: (tenantId: string) => ['campaigns', tenantId] as const,
  billing: (tenantId: string) => ['billing', tenantId] as const,
  invoices: (tenantId: string) => ['invoices', tenantId] as const,
  gateway: ['gateway-status'] as const,
};

export function useLeadsQuery(initialData?: readonly Lead[]) {
  const { user } = useSession();
  return useQuery({
    queryKey: queryKeys.leads(user.tenantId),
    queryFn: async () => (await api.discovery.listLeads(user.tenantId)).leads,
    // Speed-to-lead is the product: new webhook leads must surface without a
    // manual refresh. Poll while the tab is visible.
    refetchInterval: 15_000,
    refetchIntervalInBackground: false,
    ...(initialData === undefined ? {} : { initialData }),
  });
}

export function useEvaluationsQuery(initialData?: readonly LeadEvaluation[]) {
  const { user, can } = useSession();
  return useQuery({
    queryKey: queryKeys.evaluations(user.tenantId),
    queryFn: async () => (await api.ai.listEvaluations(user.tenantId)).evaluations,
    enabled: can('ai:read'),
    refetchInterval: 15_000,
    refetchIntervalInBackground: false,
    ...(initialData === undefined ? {} : { initialData }),
  });
}

export function useLeadMessagesQuery(leadId: string, initialData?: readonly OutboundMessage[]) {
  const { user, can } = useSession();
  return useQuery({
    queryKey: queryKeys.messages(user.tenantId, leadId),
    queryFn: async () =>
      (await api.outreach.listMessages(user.tenantId, { leadId, limit: 50 })).messages,
    enabled: can('outreach:read'),
    ...(initialData === undefined ? {} : { initialData }),
  });
}

export function useTemplatesQuery(initialData?: readonly MessageTemplate[]) {
  const { user } = useSession();
  return useQuery({
    queryKey: queryKeys.templates(user.tenantId),
    queryFn: async () => (await api.outreach.listTemplates(user.tenantId, { limit: 100 })).templates,
    ...(initialData === undefined ? {} : { initialData }),
  });
}

export function useSequencesQuery(initialData?: readonly Sequence[]) {
  const { user } = useSession();
  return useQuery({
    queryKey: queryKeys.sequences(user.tenantId),
    queryFn: async () => (await api.outreach.listSequences(user.tenantId, { limit: 100 })).sequences,
    ...(initialData === undefined ? {} : { initialData }),
  });
}

export function useActivityQuery(initialData?: readonly OutboundMessage[]) {
  const { user, can } = useSession();
  return useQuery({
    queryKey: queryKeys.messages(user.tenantId),
    queryFn: async () => (await api.outreach.listMessages(user.tenantId, { limit: 60 })).messages,
    enabled: can('outreach:read'),
    ...(initialData === undefined ? {} : { initialData }),
    // The delivery feed is a live operational view: poll while visible.
    refetchInterval: 5_000,
    refetchIntervalInBackground: false,
  });
}

export function useAdAccountsQuery(initialData?: readonly AdAccount[]) {
  const { user } = useSession();
  return useQuery({
    queryKey: queryKeys.adAccounts(user.tenantId),
    queryFn: async () => (await api.discovery.listAdAccounts(user.tenantId)).adAccounts,
    ...(initialData === undefined ? {} : { initialData }),
  });
}

export function useCampaignsQuery(initialData?: readonly Campaign[]) {
  const { user } = useSession();
  return useQuery({
    queryKey: queryKeys.campaigns(user.tenantId),
    queryFn: async () => (await api.discovery.listCampaigns(user.tenantId, 100)).campaigns,
    ...(initialData === undefined ? {} : { initialData }),
  });
}

export function useBillingQuery(initialData?: TenantBilling) {
  const { user, can } = useSession();
  return useQuery({
    queryKey: queryKeys.billing(user.tenantId),
    queryFn: async () => api.billing.getTenantBilling(user.tenantId),
    enabled: can('billing:read'),
    ...(initialData === undefined ? {} : { initialData }),
  });
}

export function useInvoicesQuery(initialData?: readonly Invoice[]) {
  const { user, can } = useSession();
  return useQuery({
    queryKey: queryKeys.invoices(user.tenantId),
    queryFn: async () => (await api.billing.listInvoices(user.tenantId, 24)).invoices,
    enabled: can('billing:read'),
    ...(initialData === undefined ? {} : { initialData }),
  });
}
