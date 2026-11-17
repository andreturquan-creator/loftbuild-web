import type { ApiClient } from '../http';
import type {
  AdAccount,
  Campaign,
  CampaignSyncResult,
  ConnectAdAccountInput,
  CreateMarketingCampaignInput,
  Lead,
  MarketingCampaign,
} from '../types';

export interface ListLeadsResponse {
  readonly leads: readonly Lead[];
}

export interface ListAdAccountsResponse {
  readonly adAccounts: readonly AdAccount[];
}

export interface ListCampaignsResponse {
  readonly campaigns: readonly Campaign[];
}

export interface ListMarketingCampaignsResponse {
  readonly campaigns: readonly MarketingCampaign[];
}

export function discoveryApi(client: ApiClient) {
  return {
    listLeads(tenantId: string, limit = 100): Promise<ListLeadsResponse> {
      return client.get<ListLeadsResponse>(
        `/discovery/tenants/${encodeURIComponent(tenantId)}/leads`,
        { query: { limit } },
      );
    },

    listAdAccounts(tenantId: string): Promise<ListAdAccountsResponse> {
      return client.get<ListAdAccountsResponse>(
        `/discovery/tenants/${encodeURIComponent(tenantId)}/ad-accounts`,
      );
    },

    connectAdAccount(tenantId: string, input: ConnectAdAccountInput): Promise<AdAccount> {
      return client.post<AdAccount>(
        `/discovery/tenants/${encodeURIComponent(tenantId)}/ad-accounts`,
        { body: input },
      );
    },

    disconnectAdAccount(tenantId: string, externalAccountId: string): Promise<AdAccount> {
      return client.delete<AdAccount>(
        `/discovery/tenants/${encodeURIComponent(tenantId)}/ad-accounts/${encodeURIComponent(externalAccountId)}`,
      );
    },

    syncCampaigns(tenantId: string, externalAccountId?: string): Promise<CampaignSyncResult> {
      return client.post<CampaignSyncResult>(
        `/discovery/tenants/${encodeURIComponent(tenantId)}/campaigns/sync`,
        { body: externalAccountId === undefined ? {} : { externalAccountId } },
      );
    },

    listCampaigns(tenantId: string, limit = 100): Promise<ListCampaignsResponse> {
      return client.get<ListCampaignsResponse>(
        `/discovery/tenants/${encodeURIComponent(tenantId)}/campaigns`,
        { query: { limit } },
      );
    },

    updateCampaignBudget(
      tenantId: string,
      externalCampaignId: string,
      dailyBudgetCents: number,
    ): Promise<Campaign> {
      return client.patch<Campaign>(
        `/discovery/tenants/${encodeURIComponent(tenantId)}/campaigns/${encodeURIComponent(externalCampaignId)}/budget`,
        { body: { dailyBudgetCents } },
      );
    },

    /** First-party attribution campaigns used by the public enquiry form. */
    listMarketingCampaigns(
      tenantId: string,
      limit = 100,
    ): Promise<ListMarketingCampaignsResponse> {
      return client.get<ListMarketingCampaignsResponse>(
        `/discovery/tenants/${encodeURIComponent(tenantId)}/marketing-campaigns`,
        { query: { limit } },
      );
    },

    createMarketingCampaign(
      tenantId: string,
      input: CreateMarketingCampaignInput,
    ): Promise<MarketingCampaign> {
      return client.post<MarketingCampaign>(
        `/discovery/tenants/${encodeURIComponent(tenantId)}/marketing-campaigns`,
        { body: input },
      );
    },
  };
}

export type DiscoveryApi = ReturnType<typeof discoveryApi>;
