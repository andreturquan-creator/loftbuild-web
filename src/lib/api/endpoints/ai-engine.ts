import type { ApiClient } from '../http';
import type {
  LeadAnalytics,
  LeadEvaluation,
  ScoringConfiguration,
  Timeline,
} from '../types';

export interface ListEvaluationsResponse {
  readonly evaluations: readonly LeadEvaluation[];
}

export interface EvaluationResponse {
  readonly evaluation: LeadEvaluation;
}

export interface AnalyticsResponse {
  readonly analytics: LeadAnalytics;
}

export interface ConfigurationResponse {
  readonly configuration: ScoringConfiguration;
}

export interface ScoreLeadInput {
  readonly leadId?: string | null;
  readonly propertyType?: string;
  readonly timeline: Timeline;
  readonly budgetCents?: number | null;
}

export interface UpdateScoringConfigurationInput {
  readonly expectedVersion: number;
  readonly weights: ScoringConfiguration['weights'];
  readonly warmthThresholds: ScoringConfiguration['warmthThresholds'];
  readonly qualificationThresholds: ScoringConfiguration['qualificationThresholds'];
}

export function aiEngineApi(client: ApiClient) {
  return {
    listEvaluations(tenantId: string, limit = 100): Promise<ListEvaluationsResponse> {
      return client.get<ListEvaluationsResponse>(
        `/ai-engine/tenants/${encodeURIComponent(tenantId)}/evaluations`,
        { query: { limit } },
      );
    },

    getEvaluation(tenantId: string, evaluationId: string): Promise<EvaluationResponse> {
      return client.get<EvaluationResponse>(
        `/ai-engine/tenants/${encodeURIComponent(tenantId)}/evaluations/${encodeURIComponent(evaluationId)}`,
      );
    },

    scoreLead(
      tenantId: string,
      input: ScoreLeadInput,
      idempotencyKey?: string,
    ): Promise<{ readonly evaluation: LeadEvaluation; readonly replayed: boolean }> {
      return client.post(
        `/ai-engine/tenants/${encodeURIComponent(tenantId)}/evaluations`,
        {
          body: input,
          ...(idempotencyKey === undefined ? {} : { idempotencyKey }),
        },
      );
    },

    getLeadAnalytics(tenantId: string, windowDays = 30): Promise<AnalyticsResponse> {
      return client.get<AnalyticsResponse>(
        `/ai-engine/tenants/${encodeURIComponent(tenantId)}/analytics/leads`,
        { query: { windowDays } },
      );
    },

    getScoringConfiguration(tenantId: string): Promise<ConfigurationResponse> {
      return client.get<ConfigurationResponse>(
        `/ai-engine/tenants/${encodeURIComponent(tenantId)}/scoring-configuration`,
      );
    },

    updateScoringConfiguration(
      tenantId: string,
      input: UpdateScoringConfigurationInput,
    ): Promise<ConfigurationResponse> {
      return client.put<ConfigurationResponse>(
        `/ai-engine/tenants/${encodeURIComponent(tenantId)}/scoring-configuration`,
        { body: input },
      );
    },
  };
}

export type AiEngineApi = ReturnType<typeof aiEngineApi>;
