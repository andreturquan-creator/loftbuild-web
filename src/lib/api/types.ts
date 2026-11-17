/**
 * Wire types for the LoftBuild.os API gateway (`/api/v1`).
 *
 * These interfaces mirror the JSON produced by the backend HTTP adapters in
 * `loft-acquisition-engine/src/modules/<module>/interface/http` — not the
 * internal application views. Where a serializer omits a field the view still
 * carries (for example `campaignId` on outbound messages), the field is
 * omitted here too, so the compiler enforces what the gateway actually sends.
 *
 * Dates cross the wire as ISO-8601 strings.
 */

/* -------------------------------------------------------------------------- */
/* Transport                                                                  */
/* -------------------------------------------------------------------------- */

/** RFC 9457 problem document produced by the gateway error middleware. */
export interface ProblemDetails {
  readonly type: string;
  readonly title: string;
  readonly status: number;
  readonly detail: string;
  readonly instance: string;
  readonly code: string;
  readonly requestId: string;
  readonly errors?: readonly ProblemDetailItem[];
  readonly meta?: Readonly<Record<string, unknown>>;
}

export interface ProblemDetailItem {
  readonly path: string;
  readonly message: string;
}

/* -------------------------------------------------------------------------- */
/* Identity & access                                                          */
/* -------------------------------------------------------------------------- */

export const ROLES = ['platform_admin', 'owner', 'admin', 'operator'] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = {
  tenantCreate: 'tenant:create',
  tenantList: 'tenant:list',
  tenantRead: 'tenant:read',
  tenantManage: 'tenant:manage',
  tenantSuspend: 'tenant:suspend',
  tenantClose: 'tenant:close',
  billingRead: 'billing:read',
  billingManage: 'billing:manage',
  discoveryRead: 'discovery:read',
  discoveryManage: 'discovery:manage',
  aiRead: 'ai:read',
  aiManage: 'ai:manage',
  outreachRead: 'outreach:read',
  outreachManage: 'outreach:manage',
  outreachDispatch: 'outreach:dispatch',
  crmRead: 'crm:read',
  crmManage: 'crm:manage',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

/* -------------------------------------------------------------------------- */
/* Tenant                                                                     */
/* -------------------------------------------------------------------------- */

export const TENANT_STATUSES = ['active', 'suspended', 'closed'] as const;
export type TenantStatus = (typeof TENANT_STATUSES)[number];

export const TENANT_VERIFICATION_STATUSES = ['verified', 'inactive', 'unknown'] as const;
export type TenantVerificationStatus = (typeof TENANT_VERIFICATION_STATUSES)[number];

export interface Tenant {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly status: TenantStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface ClientAccount extends Tenant {
  readonly ownerUserId: string;
  readonly ownerEmail: string;
}

export interface TenantListResponse {
  readonly tenants: readonly Tenant[];
}

export interface CreateClientAccountInput {
  readonly name: string;
  readonly slug: string;
  readonly ownerEmail: string;
  readonly ownerName?: string;
}

export interface AddMemberInput {
  readonly email: string;
  readonly displayName?: string;
  readonly role: 'owner' | 'admin' | 'operator';
}

export interface TenantMember {
  readonly tenantId: string;
  readonly userId: string;
  readonly email: string;
  readonly displayName: string | null;
  readonly role: Role;
  readonly userStatus: 'active' | 'invited' | 'disabled';
}

export interface TenantVerification {
  readonly tenantId: string;
  readonly status: TenantVerificationStatus;
  readonly checkedAt: string;
  readonly tenantStatus?: TenantStatus;
}

/* -------------------------------------------------------------------------- */
/* Discovery                                                                  */
/* -------------------------------------------------------------------------- */

export const LEAD_SOURCES = ['facebook', 'website', 'manual'] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

export const LEAD_STATUSES = [
  'new',
  'contact_attempted',
  'qualified',
  'unqualified',
  'converted',
  'archived',
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_WARMTH_LEVELS = ['hot', 'warm', 'cool', 'cold'] as const;
export type LeadWarmth = (typeof LEAD_WARMTH_LEVELS)[number];

export const LOFT_TYPES = ['dormer', 'hip_to_gable', 'rooflight', 'mansard', 'unknown'] as const;
export type LoftType = (typeof LOFT_TYPES)[number];

export const SUITABILITY_STATUSES = [
  'unassessed',
  'suitable',
  'survey_required',
  'unsuitable',
] as const;
export type SuitabilityStatus = (typeof SUITABILITY_STATUSES)[number];

export interface Lead {
  readonly id: string;
  readonly tenantId: string;
  readonly adAccountId: string | null;
  readonly source: LeadSource;
  readonly externalLeadId: string;
  readonly formId: string | null;
  readonly campaignId: string | null;
  readonly campaignKey: string | null;
  readonly adId: string | null;
  readonly fullName: string | null;
  readonly email: string | null;
  readonly phone: string | null;
  readonly postcode: string | null;
  readonly propertyType: string | null;
  readonly loftType: LoftType | null;
  readonly timeline: Timeline | null;
  readonly budgetCents: number | null;
  readonly bedrooms: number | null;
  readonly suitability: SuitabilityStatus;
  readonly consentGiven: boolean;
  readonly marketingOptIn: boolean;
  readonly utmSource: string | null;
  readonly utmCampaign: string | null;
  readonly landingPage: string | null;
  readonly message: string | null;
  readonly status: LeadStatus;
  readonly warmth: LeadWarmth;
  readonly retentionExpiresAt: string | null;
  readonly redactedAt: string | null;
  readonly capturedAt: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export const MARKETING_CHANNELS = [
  'facebook',
  'google',
  'website',
  'referral',
  'other',
] as const;
export type MarketingChannel = (typeof MARKETING_CHANNELS)[number];

export const MARKETING_CAMPAIGN_STATUSES = ['active', 'paused', 'archived'] as const;
export type MarketingCampaignStatus = (typeof MARKETING_CAMPAIGN_STATUSES)[number];

export interface MarketingCampaign {
  readonly id: string;
  readonly tenantId: string;
  readonly name: string;
  readonly channel: MarketingChannel;
  readonly publicKey: string;
  readonly externalCampaignId: string | null;
  readonly utmSource: string | null;
  readonly utmMedium: string | null;
  readonly utmCampaign: string | null;
  readonly landingPage: string | null;
  readonly status: MarketingCampaignStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateMarketingCampaignInput {
  readonly name: string;
  readonly publicKey: string;
  readonly channel?: MarketingChannel;
  readonly externalCampaignId?: string;
  readonly utmSource?: string;
  readonly utmMedium?: string;
  readonly utmCampaign?: string;
  readonly landingPage?: string;
}

export const AD_ACCOUNT_PROVIDERS = ['facebook'] as const;
export type AdAccountProvider = (typeof AD_ACCOUNT_PROVIDERS)[number];

export const AD_ACCOUNT_STATUSES = ['active', 'revoked', 'expired'] as const;
export type AdAccountStatus = (typeof AD_ACCOUNT_STATUSES)[number];

export interface AdAccount {
  readonly id: string;
  readonly tenantId: string;
  readonly provider: AdAccountProvider;
  readonly externalAccountId: string;
  readonly accountName: string;
  readonly pageId: string | null;
  readonly currency: string;
  readonly timezone: string;
  readonly status: AdAccountStatus;
  readonly tokenExpiresAt: string | null;
  readonly lastSyncedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export const CAMPAIGN_STATUSES = ['active', 'paused', 'archived', 'completed', 'unknown'] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export interface Campaign {
  readonly id: string;
  readonly externalCampaignId: string;
  readonly name: string;
  readonly status: CampaignStatus;
  readonly objective: string | null;
  readonly dailyBudgetCents: number | null;
  readonly lifetimeBudgetCents: number | null;
  readonly spendCents: number;
  readonly impressions: number;
  readonly clicks: number;
  readonly leads: number;
  readonly syncedAt: string;
}

export interface CampaignSyncResult {
  readonly adAccountId: string;
  readonly syncedCampaigns: number;
  readonly syncedAt: string;
}

export interface ConnectAdAccountInput {
  readonly code: string;
  readonly redirectUri: string;
  readonly externalAccountId?: string;
  readonly pageId?: string;
}

/* -------------------------------------------------------------------------- */
/* AI engine                                                                  */
/* -------------------------------------------------------------------------- */

export const PROPERTY_TYPES = [
  'detached',
  'semi_detached',
  'terraced',
  'bungalow',
  'flat',
  'other',
] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const TIMELINES = [
  'immediate',
  'within_3_months',
  'within_6_months',
  'within_12_months',
  'beyond_12_months',
  'unknown',
] as const;
export type Timeline = (typeof TIMELINES)[number];

export const BUDGET_BANDS = ['under_20k', '20k_40k', '40k_60k', '60k_plus', 'unknown'] as const;
export type BudgetBand = (typeof BUDGET_BANDS)[number];

export const QUALIFICATIONS = ['qualified', 'nurture', 'disqualified'] as const;
export type Qualification = (typeof QUALIFICATIONS)[number];

export interface ScoreComponent {
  readonly weight: number;
  readonly rating: number;
  readonly points: number;
}

export interface ScoreBreakdown {
  readonly propertyType: ScoreComponent;
  readonly timeline: ScoreComponent;
  readonly budget: ScoreComponent;
}

/** A single immutable scoring decision. `rationale` is PII-free by design. */
export interface LeadEvaluation {
  readonly id: string;
  readonly tenantId: string;
  readonly leadId: string | null;
  readonly propertyType: PropertyType;
  readonly timeline: Timeline;
  readonly budgetCents: number | null;
  readonly budgetBand: BudgetBand;
  readonly score: number;
  readonly confidence: number;
  readonly warmth: LeadWarmth;
  readonly qualification: Qualification;
  readonly breakdown: ScoreBreakdown;
  readonly rationale: string;
  readonly rubricVersion: string;
  readonly configurationVersion: number;
  readonly idempotencyKey: string | null;
  readonly evaluatedAt: string;
}

export interface AnalyticsBucket {
  readonly key: string;
  readonly count: number;
  readonly percentage: number;
  readonly averageScore: number;
}

export interface LeadAnalytics {
  readonly tenantId: string;
  readonly windowDays: number;
  readonly generatedAt: string;
  readonly totalEvaluations: number;
  readonly scoredLeads: number;
  readonly averageScore: number;
  readonly warmth: readonly AnalyticsBucket[];
  readonly qualification: readonly AnalyticsBucket[];
  readonly propertyType: readonly AnalyticsBucket[];
  readonly timeline: readonly AnalyticsBucket[];
}

export interface ScoringConfiguration {
  readonly tenantId: string;
  readonly version: number;
  readonly weights: { readonly propertyType: number; readonly timeline: number; readonly budget: number };
  readonly warmthThresholds: { readonly hot: number; readonly warm: number; readonly cool: number };
  readonly qualificationThresholds: { readonly qualified: number; readonly nurture: number };
  readonly updatedAt: string | null;
}

/* -------------------------------------------------------------------------- */
/* Outreach                                                                   */
/* -------------------------------------------------------------------------- */

export const CHANNELS = ['email', 'sms', 'whatsapp'] as const;
export type Channel = (typeof CHANNELS)[number];

export const TEMPLATE_STATUSES = ['draft', 'active', 'archived'] as const;
export type TemplateStatus = (typeof TEMPLATE_STATUSES)[number];

export interface MessageTemplate {
  readonly id: string;
  readonly tenantId: string;
  readonly code: string;
  readonly name: string;
  readonly channel: Channel;
  readonly status: TemplateStatus;
  readonly subject: string | null;
  readonly body: string;
  readonly variables: readonly string[];
  readonly providerTemplateName: string | null;
  readonly language: string;
  readonly version: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export const SEQUENCE_STATUSES = ['draft', 'active', 'paused', 'archived'] as const;
export type SequenceStatus = (typeof SEQUENCE_STATUSES)[number];

export interface SequenceStep {
  readonly stepNumber: number;
  readonly channel: Channel;
  readonly templateId: string;
  readonly delayMinutes: number;
}

export interface SendingWindow {
  readonly startMinute: number;
  readonly endMinute: number;
  readonly timeZone: string;
}

export interface SequenceTrigger {
  readonly minWarmth: LeadWarmth | null;
  readonly minQualification: Qualification | null;
}

export interface Sequence {
  readonly id: string;
  readonly tenantId: string;
  readonly code: string;
  readonly name: string;
  readonly status: SequenceStatus;
  readonly dailyLimit: number;
  readonly sendingWindow: SendingWindow;
  readonly trigger: SequenceTrigger;
  readonly steps: readonly SequenceStep[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

export const DELIVERY_STATES = ['queued', 'sent', 'delivered', 'failed', 'replied'] as const;
export type DeliveryState = (typeof DELIVERY_STATES)[number];

export interface OutboundMessage {
  readonly id: string;
  readonly tenantId: string;
  readonly leadId: string;
  readonly channel: Channel;
  readonly recipient: string;
  readonly subject: string | null;
  readonly body: string;
  readonly status: DeliveryState;
  readonly templateId: string | null;
  readonly sequenceId: string | null;
  readonly sequenceStep: number | null;
  readonly provider: string | null;
  readonly providerMessageId: string | null;
  readonly attempts: number;
  readonly maxAttempts: number;
  readonly scheduledFor: string;
  readonly nextAttemptAt: string | null;
  readonly failureCode: string | null;
  readonly failureReason: string | null;
  readonly sentAt: string | null;
  readonly deliveredAt: string | null;
  readonly failedAt: string | null;
  readonly repliedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface TriggerFollowUpInput {
  readonly templateId?: string | null;
  readonly channel?: Channel | null;
  readonly subject?: string | null;
  readonly body?: string | null;
  readonly variables?: Readonly<Record<string, string>>;
  readonly scheduledFor?: string | null;
}

export interface TriggerFollowUpResult {
  readonly message: OutboundMessage;
  readonly dispatched: boolean;
  readonly replayed: boolean;
}

export interface DispatchSummary {
  readonly claimed: number;
  readonly sent: number;
  readonly retried: number;
  readonly failed: number;
  readonly deferred: number;
  readonly skipped: number;
}

export interface CreateTemplateInput {
  readonly code: string;
  readonly name: string;
  readonly channel: Channel;
  readonly subject?: string | null;
  readonly body: string;
  readonly providerTemplateName?: string | null;
  readonly language?: string;
  readonly status?: 'draft' | 'active';
}

export interface UpdateTemplateInput {
  readonly expectedVersion: number;
  readonly name: string;
  readonly subject?: string | null;
  readonly body: string;
  readonly providerTemplateName?: string | null;
  readonly language?: string;
  readonly status?: 'draft' | 'active';
}

export interface CreateSequenceInput {
  readonly code: string;
  readonly name: string;
  readonly steps: readonly {
    readonly channel: Channel;
    readonly templateId: string;
    readonly delayMinutes: number;
  }[];
  readonly dailyLimit?: number;
  readonly sendingWindow?: SendingWindow;
  readonly trigger?: SequenceTrigger;
  readonly status?: 'draft' | 'active';
}

/* -------------------------------------------------------------------------- */
/* Billing                                                                    */
/* -------------------------------------------------------------------------- */

export const BILLING_PLAN_CODES = ['starter', 'growth', 'scale'] as const;
export type BillingPlanCode = (typeof BILLING_PLAN_CODES)[number];

export const SUBSCRIPTION_STATUSES = [
  'trialing',
  'active',
  'past_due',
  'canceled',
  'incomplete',
  'unpaid',
] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export const INVOICE_STATUSES = ['draft', 'open', 'paid', 'uncollectible', 'void'] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export interface BillingPlanEntitlements {
  readonly activeCampaigns: number;
  readonly qualifiedLeadsPerMonth: number;
  readonly teamSeats: number;
}

export interface BillingPlan {
  readonly code: BillingPlanCode;
  readonly name: string;
  readonly description: string;
  readonly unitAmountCents: number;
  readonly currency: string;
  readonly interval: 'month';
  readonly entitlements: BillingPlanEntitlements;
}

export interface Subscription {
  readonly stripeSubscriptionId: string;
  readonly planCode: BillingPlanCode;
  readonly status: SubscriptionStatus;
  readonly currentPeriodStart: string | null;
  readonly currentPeriodEnd: string | null;
  readonly cancelAtPeriodEnd: boolean;
}

export type BillingEntitlementReason =
  | 'tenant_unknown'
  | 'tenant_inactive'
  | 'no_subscription'
  | SubscriptionStatus;

export interface BillingEntitlement {
  readonly allowed: boolean;
  readonly reason: BillingEntitlementReason;
  readonly planCode?: BillingPlanCode;
  readonly subscriptionStatus?: SubscriptionStatus;
}

export interface TenantBilling {
  readonly tenantId: string;
  readonly tenant: TenantVerification;
  readonly subscription: Subscription | null;
  readonly entitlement: BillingEntitlement;
}

export interface Invoice {
  readonly id: string;
  readonly number: string | null;
  readonly status: InvoiceStatus;
  readonly currency: string;
  readonly amountDueCents: number;
  readonly amountPaidCents: number;
  readonly periodStart: string | null;
  readonly periodEnd: string | null;
  readonly hostedInvoiceUrl: string | null;
  readonly invoicePdfUrl: string | null;
  readonly createdAt: string;
}

export interface CheckoutSession {
  readonly sessionId: string;
  readonly url: string;
  readonly planCode: BillingPlanCode;
}

/* -------------------------------------------------------------------------- */
/* CRM                                                                        */
/* -------------------------------------------------------------------------- */

export const PIPELINE_STAGES = [
  'new',
  'contacted',
  'qualified',
  'appointment_booked',
  'quoted',
  'won',
  'lost',
] as const;
export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export interface CrmLead {
  readonly leadId: string;
  readonly tenantId: string;
  readonly source: LeadSource;
  readonly campaignId: string | null;
  readonly campaignKey: string | null;
  readonly fullName: string | null;
  readonly email: string | null;
  readonly phone: string | null;
  readonly postcode: string | null;
  readonly propertyType: string | null;
  readonly loftType: LoftType | null;
  readonly timeline: Timeline | null;
  readonly budgetCents: number | null;
  readonly bedrooms: number | null;
  readonly leadStatus: LeadStatus;
  readonly warmth: LeadWarmth;
  readonly capturedAt: string;
  readonly redactedAt: string | null;
  readonly stage: PipelineStage;
  readonly stageChangedAt: string;
}

export interface PipelineStageGroup {
  readonly stage: PipelineStage;
  readonly label: string;
  readonly count: number;
  readonly leads: readonly CrmLead[];
}

export interface CrmPipeline {
  readonly tenantId: string;
  readonly generatedAt: string;
  readonly stages: readonly PipelineStageGroup[];
  readonly totals: {
    readonly leads: number;
    readonly open: number;
    readonly won: number;
    readonly lost: number;
  };
}

export const APPOINTMENT_KINDS = [
  'site_survey',
  'design_consultation',
  'callback',
  'other',
] as const;
export type AppointmentKind = (typeof APPOINTMENT_KINDS)[number];

export const APPOINTMENT_STATUSES = ['scheduled', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export interface CrmAppointment {
  readonly id: string;
  readonly leadId: string;
  readonly kind: AppointmentKind;
  readonly status: AppointmentStatus;
  readonly scheduledFor: string;
  readonly durationMinutes: number;
  readonly location: string | null;
  readonly notes: string | null;
  readonly assignedUserId: string | null;
  readonly completedAt: string | null;
  readonly cancelledAt: string | null;
  readonly cancellationReason: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export const QUOTATION_STATUSES = ['draft', 'sent', 'accepted', 'declined', 'expired'] as const;
export type QuotationStatus = (typeof QUOTATION_STATUSES)[number];

export interface CrmQuotation {
  readonly id: string;
  readonly leadId: string;
  readonly reference: string;
  readonly amountCents: number;
  readonly currency: string;
  readonly status: QuotationStatus;
  readonly validUntil: string | null;
  readonly notes: string | null;
  readonly sentAt: string | null;
  readonly acceptedAt: string | null;
  readonly declinedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export const DEAL_STATUSES = ['open', 'won', 'lost'] as const;
export type DealStatus = (typeof DEAL_STATUSES)[number];

export interface CrmDeal {
  readonly id: string;
  readonly leadId: string;
  readonly quotationId: string | null;
  readonly valueCents: number;
  readonly currency: string;
  readonly status: DealStatus;
  readonly expectedCloseDate: string | null;
  readonly lossReason: string | null;
  readonly wonAt: string | null;
  readonly lostAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CrmStageEvent {
  readonly id: string;
  readonly fromStage: PipelineStage | null;
  readonly toStage: PipelineStage;
  readonly actorUserId: string;
  readonly note: string | null;
  readonly occurredAt: string;
}

export interface CrmLeadDetail {
  readonly lead: CrmLead;
  readonly stageHistory: readonly CrmStageEvent[];
  readonly appointments: readonly CrmAppointment[];
  readonly quotations: readonly CrmQuotation[];
  readonly deal: CrmDeal | null;
}

export interface CrmDashboardTotals {
  readonly leads: number;
  readonly qualifiedLeads: number;
  readonly appointments: number;
  readonly appointmentsCompleted: number;
  readonly quotations: number;
  readonly quotationsAccepted: number;
  readonly openDeals: number;
  readonly wonDeals: number;
  readonly lostDeals: number;
  readonly pipelineValueCents: number;
  readonly wonValueCents: number;
  readonly totalSpendCents: number;
  readonly conversionRate: number;
  readonly averageDealValueCents: number;
  readonly costPerLeadCents: number | null;
  readonly costPerAcquisitionCents: number | null;
}

export interface CrmDashboardSource {
  readonly source: LeadSource;
  readonly leads: number;
  readonly wonDeals: number;
  readonly wonValueCents: number;
  readonly spendCents: number;
  readonly costPerLeadCents: number | null;
  readonly costPerAcquisitionCents: number | null;
}

export interface CrmDashboardCampaign {
  readonly key: string;
  readonly name: string;
  readonly channel: string;
  readonly leads: number;
  readonly wonDeals: number;
  readonly wonValueCents: number;
  readonly spendCents: number;
  readonly costPerLeadCents: number | null;
  readonly costPerAcquisitionCents: number | null;
}

export interface CrmDashboard {
  readonly tenantId: string;
  readonly windowDays: number;
  readonly generatedAt: string;
  readonly funnel: readonly {
    readonly stage: PipelineStage;
    readonly label: string;
    readonly count: number;
  }[];
  readonly totals: CrmDashboardTotals;
  readonly sources: readonly CrmDashboardSource[];
  readonly campaigns: readonly CrmDashboardCampaign[];
  readonly appointments: {
    readonly scheduled: number;
    readonly completed: number;
    readonly cancelled: number;
    readonly noShow: number;
    readonly upcoming: number;
  };
  readonly quotations: {
    readonly draft: number;
    readonly sent: number;
    readonly accepted: number;
    readonly declined: number;
    readonly expired: number;
    readonly totalValueCents: number;
    readonly acceptedValueCents: number;
  };
}

export interface CreateAppointmentInput {
  readonly leadId: string;
  readonly kind?: AppointmentKind;
  readonly scheduledFor: string;
  readonly durationMinutes?: number;
  readonly location?: string;
  readonly notes?: string;
  readonly assignedUserId?: string;
}

export type AppointmentAction = 'complete' | 'cancel' | 'no_show' | 'reschedule';

export interface UpdateAppointmentInput {
  readonly action: AppointmentAction;
  readonly scheduledFor?: string;
  readonly durationMinutes?: number;
  readonly cancellationReason?: string;
}

export interface CreateQuotationInput {
  readonly leadId: string;
  readonly reference?: string;
  readonly amountCents: number;
  readonly validUntil?: string;
  readonly notes?: string;
}

export interface QuotationMutationResult {
  readonly quotation: CrmQuotation;
  readonly deal: CrmDeal | null;
}

export interface CreateDealInput {
  readonly leadId: string;
  readonly quotationId?: string;
  readonly valueCents?: number;
  readonly expectedCloseDate?: string;
}
