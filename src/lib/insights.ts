import type {
  Campaign,
  Lead,
  LeadEvaluation,
  LeadStatus,
  LeadWarmth,
  OutboundMessage,
} from '@/lib/api/types';

/**
 * Derived operational intelligence for the command center.
 *
 * Every number shown on the overview is computed from the same gateway rows the
 * detail screens use. Nothing here is sampled or estimated: if a metric cannot
 * be derived from the payload it is returned as `null` and rendered as "—".
 */

export const FIRST_RESPONSE_TARGET_MINUTES = 5;

export const ACTIVE_LEAD_STATUSES: readonly LeadStatus[] = [
  'new',
  'contact_attempted',
  'qualified',
];

export const PIPELINE_STATUS_ORDER: readonly LeadStatus[] = [
  'new',
  'contact_attempted',
  'qualified',
  'converted',
  'unqualified',
  'archived',
];

export const WARMTH_RANK: Readonly<Record<LeadWarmth, number>> = Object.freeze({
  hot: 4,
  warm: 3,
  cool: 2,
  cold: 1,
});

export interface LeadInsight {
  readonly lead: Lead;
  readonly evaluation: LeadEvaluation | undefined;
  readonly warmth: LeadWarmth;
  readonly score: number | null;
  /** First successful outbound message after capture, in minutes. */
  readonly responseMinutes: number | null;
  readonly firstResponseAt: string | null;
  readonly awaitingFirstTouch: boolean;
  readonly waitingMinutes: number;
}

function sentAtOf(message: OutboundMessage): number | null {
  if (message.status === 'queued' || message.status === 'failed') {
    return null;
  }
  const value = message.sentAt ?? message.deliveredAt ?? message.repliedAt;
  if (value === null) {
    return null;
  }
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
}

export function latestEvaluationsByLead(
  evaluations: readonly LeadEvaluation[],
): Map<string, LeadEvaluation> {
  const result = new Map<string, LeadEvaluation>();
  for (const evaluation of evaluations) {
    if (evaluation.leadId === null) {
      continue;
    }
    const current = result.get(evaluation.leadId);
    if (current === undefined || Date.parse(evaluation.evaluatedAt) > Date.parse(current.evaluatedAt)) {
      result.set(evaluation.leadId, evaluation);
    }
  }
  return result;
}

export function buildLeadInsights(
  leads: readonly Lead[],
  evaluations: readonly LeadEvaluation[],
  messages: readonly OutboundMessage[],
  now: number = Date.now(),
): readonly LeadInsight[] {
  const evaluationsByLead = latestEvaluationsByLead(evaluations);
  const firstResponse = new Map<string, number>();

  for (const message of messages) {
    const timestamp = sentAtOf(message);
    if (timestamp === null) {
      continue;
    }
    const current = firstResponse.get(message.leadId);
    if (current === undefined || timestamp < current) {
      firstResponse.set(message.leadId, timestamp);
    }
  }

  return leads.map((lead) => {
    const evaluation = evaluationsByLead.get(lead.id);
    const warmth = evaluation?.warmth ?? lead.warmth;
    const capturedAt = Date.parse(lead.capturedAt);
    const responseAt = firstResponse.get(lead.id) ?? null;
    const responseMinutes =
      responseAt === null || Number.isNaN(capturedAt)
        ? null
        : Math.max(0, (responseAt - capturedAt) / 60_000);
    const waitingMinutes = Number.isNaN(capturedAt)
      ? 0
      : Math.max(0, (now - capturedAt) / 60_000);

    return {
      lead,
      evaluation,
      warmth,
      score: evaluation?.score ?? null,
      responseMinutes,
      firstResponseAt: responseAt === null ? null : new Date(responseAt).toISOString(),
      awaitingFirstTouch: lead.status === 'new' && responseMinutes === null,
      waitingMinutes,
    };
  });
}

export interface ResponseBucket {
  readonly key: string;
  readonly label: string;
  readonly count: number;
  readonly hex: string;
  readonly minMinutes: number;
  readonly maxMinutes: number | null;
}

export interface StageSummary {
  readonly status: LeadStatus;
  readonly count: number;
  readonly valueCents: number;
}

export interface CommandMetrics {
  readonly totalLeads: number;
  readonly activeLeads: number;
  readonly capturedToday: number;
  readonly hotLeads: number;
  readonly warmthCounts: Readonly<Record<LeadWarmth, number>>;
  readonly pipelineValueCents: number;
  readonly wonValueCents: number;
  readonly convertedCount: number;
  readonly averageScore: number | null;
  readonly respondedCount: number;
  readonly medianResponseMinutes: number | null;
  readonly slaCompliancePct: number | null;
  readonly responseBuckets: readonly ResponseBucket[];
  readonly awaitingFirstTouch: readonly LeadInsight[];
  readonly spendCents: number;
  readonly dailyBudgetCents: number;
  readonly campaignLeads: number;
  readonly cplCents: number | null;
  readonly replies: number;
  readonly failedMessages: number;
}

function median(values: readonly number[]): number | null {
  if (values.length === 0) {
    return null;
  }
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2
    : (sorted[middle] ?? 0);
}

function isSameLocalDay(value: string, now: number): boolean {
  const date = new Date(value);
  const today = new Date(now);
  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}

const RESPONSE_BUCKETS: readonly Omit<ResponseBucket, 'count'>[] = Object.freeze([
  { key: 'under-5', label: 'Under 5 min', hex: '#10B981', minMinutes: 0, maxMinutes: 5 },
  { key: 'under-30', label: '5–30 min', hex: '#38BDF8', minMinutes: 5, maxMinutes: 30 },
  { key: 'under-240', label: '30 min–4 hr', hex: '#F59E0B', minMinutes: 30, maxMinutes: 240 },
  { key: 'over-240', label: 'Over 4 hr', hex: '#F43F5E', minMinutes: 240, maxMinutes: null },
]);

export function computeCommandMetrics(
  insights: readonly LeadInsight[],
  leads: readonly Lead[],
  campaigns: readonly Campaign[],
  messages: readonly OutboundMessage[],
  now: number = Date.now(),
): CommandMetrics {
  const active = insights.filter((entry) => ACTIVE_LEAD_STATUSES.includes(entry.lead.status));
  const responded = insights.filter((entry) => entry.responseMinutes !== null);
  const responseTimes = responded
    .map((entry) => entry.responseMinutes)
    .filter((value): value is number => value !== null);

  const warmthCounts: Record<LeadWarmth, number> = { hot: 0, warm: 0, cool: 0, cold: 0 };
  for (const entry of active) {
    warmthCounts[entry.warmth] += 1;
  }

  const scores = insights
    .map((entry) => entry.score)
    .filter((score): score is number => score !== null);
  const averageScore =
    scores.length === 0
      ? null
      : Math.round(scores.reduce((total, score) => total + score, 0) / scores.length);

  const responseBuckets = RESPONSE_BUCKETS.map((bucket) => ({
    ...bucket,
    count: responseTimes.filter(
      (value) =>
        value >= bucket.minMinutes && (bucket.maxMinutes === null || value < bucket.maxMinutes),
    ).length,
  }));

  const underFive = responseBuckets[0]?.count ?? 0;
  const spendCents = campaigns.reduce((total, campaign) => total + campaign.spendCents, 0);
  const campaignLeads = campaigns.reduce((total, campaign) => total + campaign.leads, 0);
  const pipelineValueCents = active.reduce(
    (total, entry) => total + (entry.evaluation?.budgetCents ?? 0),
    0,
  );
  const converted = insights.filter((entry) => entry.lead.status === 'converted');

  const awaitingFirstTouch = active
    .filter((entry) => entry.awaitingFirstTouch)
    .sort(
      (a, b) =>
        WARMTH_RANK[b.warmth] - WARMTH_RANK[a.warmth] ||
        (b.score ?? -1) - (a.score ?? -1) ||
        b.waitingMinutes - a.waitingMinutes,
    );

  return {
    totalLeads: leads.length,
    activeLeads: active.length,
    capturedToday: leads.filter((lead) => isSameLocalDay(lead.capturedAt, now)).length,
    hotLeads: warmthCounts.hot,
    warmthCounts,
    pipelineValueCents,
    wonValueCents: converted.reduce(
      (total, entry) => total + (entry.evaluation?.budgetCents ?? 0),
      0,
    ),
    convertedCount: converted.length,
    averageScore,
    respondedCount: responded.length,
    medianResponseMinutes: median(responseTimes),
    slaCompliancePct:
      responded.length === 0 ? null : Math.round((underFive / responded.length) * 100),
    responseBuckets,
    awaitingFirstTouch,
    spendCents,
    dailyBudgetCents: campaigns.reduce(
      (total, campaign) =>
        total + (campaign.status === 'active' ? (campaign.dailyBudgetCents ?? 0) : 0),
      0,
    ),
    campaignLeads,
    cplCents: campaignLeads === 0 ? null : spendCents / campaignLeads,
    replies: messages.filter((message) => message.status === 'replied').length,
    failedMessages: messages.filter((message) => message.status === 'failed').length,
  };
}

export function summarizePipeline(insights: readonly LeadInsight[]): readonly StageSummary[] {
  return PIPELINE_STATUS_ORDER.map((status) => {
    const matching = insights.filter((entry) => entry.lead.status === status);
    return {
      status,
      count: matching.length,
      valueCents: matching.reduce(
        (total, entry) => total + (entry.evaluation?.budgetCents ?? 0),
        0,
      ),
    };
  });
}

export function greetingForHour(hour: number): string {
  if (hour < 12) {
    return 'Good morning';
  }
  if (hour < 18) {
    return 'Good afternoon';
  }
  return 'Good evening';
}

export function campaignCpl(campaign: Campaign): number | null {
  return campaign.leads === 0 ? null : campaign.spendCents / campaign.leads;
}
