import type { ApiClient } from '../http';
import type {
  CrmAppointment,
  CrmDashboard,
  CrmDeal,
  CrmLead,
  CrmLeadDetail,
  CrmPipeline,
  CrmQuotation,
  CreateAppointmentInput,
  CreateDealInput,
  CreateQuotationInput,
  PipelineStage,
  QuotationMutationResult,
  UpdateAppointmentInput,
} from '../types';

export interface ListAppointmentsResponse {
  readonly appointments: readonly CrmAppointment[];
}

export interface ListQuotationsResponse {
  readonly quotations: readonly CrmQuotation[];
}

export interface ListDealsResponse {
  readonly deals: readonly CrmDeal[];
}

function tenantPath(tenantId: string, suffix: string): string {
  return `/crm/tenants/${encodeURIComponent(tenantId)}${suffix}`;
}

export function crmApi(client: ApiClient) {
  return {
    getPipeline(tenantId: string, limit = 100): Promise<CrmPipeline> {
      return client.get<CrmPipeline>(tenantPath(tenantId, '/pipeline'), { query: { limit } });
    },

    getLeadDetail(tenantId: string, leadId: string): Promise<CrmLeadDetail> {
      return client.get<CrmLeadDetail>(
        tenantPath(tenantId, `/leads/${encodeURIComponent(leadId)}`),
      );
    },

    updateStage(tenantId: string, leadId: string, stage: PipelineStage, note?: string) {
      return client.patch<CrmLead>(tenantPath(tenantId, `/leads/${encodeURIComponent(leadId)}/stage`), {
        body: { stage, ...(note === undefined ? {} : { note }) },
      });
    },

    listAppointments(tenantId: string, limit = 100): Promise<ListAppointmentsResponse> {
      return client.get<ListAppointmentsResponse>(tenantPath(tenantId, '/appointments'), {
        query: { limit },
      });
    },

    createAppointment(tenantId: string, input: CreateAppointmentInput): Promise<CrmAppointment> {
      return client.post<CrmAppointment>(tenantPath(tenantId, '/appointments'), { body: input });
    },

    updateAppointment(
      tenantId: string,
      appointmentId: string,
      input: UpdateAppointmentInput,
    ): Promise<CrmAppointment> {
      return client.patch<CrmAppointment>(
        tenantPath(tenantId, `/appointments/${encodeURIComponent(appointmentId)}`),
        { body: input },
      );
    },

    listQuotations(tenantId: string, limit = 100): Promise<ListQuotationsResponse> {
      return client.get<ListQuotationsResponse>(tenantPath(tenantId, '/quotations'), {
        query: { limit },
      });
    },

    createQuotation(
      tenantId: string,
      input: CreateQuotationInput,
    ): Promise<QuotationMutationResult> {
      return client.post<QuotationMutationResult>(tenantPath(tenantId, '/quotations'), {
        body: input,
      });
    },

    updateQuotation(
      tenantId: string,
      quotationId: string,
      action: 'send' | 'accept' | 'decline' | 'expire',
    ): Promise<QuotationMutationResult> {
      return client.patch<QuotationMutationResult>(
        tenantPath(tenantId, `/quotations/${encodeURIComponent(quotationId)}`),
        { body: { action } },
      );
    },

    listDeals(tenantId: string, limit = 100): Promise<ListDealsResponse> {
      return client.get<ListDealsResponse>(tenantPath(tenantId, '/deals'), { query: { limit } });
    },

    createDeal(tenantId: string, input: CreateDealInput): Promise<CrmDeal> {
      return client.post<CrmDeal>(tenantPath(tenantId, '/deals'), { body: input });
    },

    updateDeal(
      tenantId: string,
      dealId: string,
      action: 'win' | 'lose',
      lossReason?: string,
    ): Promise<CrmDeal> {
      return client.patch<CrmDeal>(tenantPath(tenantId, `/deals/${encodeURIComponent(dealId)}`), {
        body: { action, ...(lossReason === undefined ? {} : { lossReason }) },
      });
    },

    getDashboard(tenantId: string, windowDays = 30): Promise<CrmDashboard> {
      return client.get<CrmDashboard>(tenantPath(tenantId, '/dashboard'), {
        query: { windowDays },
      });
    },
  };
}

export type CrmApi = ReturnType<typeof crmApi>;
