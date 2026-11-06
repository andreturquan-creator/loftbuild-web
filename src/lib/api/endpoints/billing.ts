import type { ApiClient } from '../http';
import type {
  BillingEntitlement,
  BillingPlan,
  BillingPlanCode,
  CheckoutSession,
  Invoice,
  TenantBilling,
} from '../types';

export interface ListPlansResponse {
  readonly plans: readonly BillingPlan[];
}

export interface ListInvoicesResponse {
  readonly invoices: readonly Invoice[];
}

export function billingApi(client: ApiClient) {
  return {
    listPlans(): Promise<ListPlansResponse> {
      return client.get<ListPlansResponse>('/billing/plans');
    },

    getTenantBilling(tenantId: string): Promise<TenantBilling> {
      return client.get<TenantBilling>(`/billing/tenants/${encodeURIComponent(tenantId)}`);
    },

    getEntitlement(tenantId: string): Promise<BillingEntitlement> {
      return client.get<BillingEntitlement>(
        `/billing/tenants/${encodeURIComponent(tenantId)}/entitlement`,
      );
    },

    listInvoices(tenantId: string, limit = 20): Promise<ListInvoicesResponse> {
      return client.get<ListInvoicesResponse>(
        `/billing/tenants/${encodeURIComponent(tenantId)}/invoices`,
        { query: { limit } },
      );
    },

    startCheckout(tenantId: string, planCode: BillingPlanCode): Promise<CheckoutSession> {
      return client.post<CheckoutSession>(
        `/billing/tenants/${encodeURIComponent(tenantId)}/checkout`,
        { body: { planCode } },
      );
    },
  };
}

export type BillingApi = ReturnType<typeof billingApi>;
