#!/usr/bin/env node
/**
 * LoftBuild.os — local mock gateway
 *
 * A dependency-free fixture that speaks the same `/api/v1` contract as the real
 * modular monolith. It exists so the dashboard can be developed and reviewed
 * without PostgreSQL, migrations or third-party credentials.
 *
 * It is NOT part of the production path: nothing in `src/` imports it, and the
 * web app only reaches it when `API_BASE_URL` points at this port.
 *
 *   node scripts/mock-gateway.mjs --port 3100
 *   API_BASE_URL=http://127.0.0.1:3100 next dev --port 4000
 */
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

const port = Number(process.env.MOCK_PORT ?? 3100);
const TENANT_ID = '00000000-0000-4000-8000-000000000000';

const now = Date.now();
const minutesAgo = (minutes) => new Date(now - minutes * 60_000).toISOString();
const daysAgo = (days) => new Date(now - days * 86_400_000).toISOString();
const daysAhead = (days) => new Date(now + days * 86_400_000).toISOString();

const CAMPAIGNS = [
  {
    id: randomUUID(),
    externalCampaignId: '120210000001',
    name: 'Loft conversions — London',
    status: 'active',
    objective: 'LEAD_GENERATION',
    dailyBudgetCents: 7_500,
    lifetimeBudgetCents: null,
    spendCents: 482_300,
    impressions: 184_320,
    clicks: 4_310,
    leads: 9,
    syncedAt: minutesAgo(22),
  },
  {
    id: randomUUID(),
    externalCampaignId: '120210000002',
    name: 'Dormer specialist — Surrey',
    status: 'active',
    objective: 'LEAD_GENERATION',
    dailyBudgetCents: 4_500,
    lifetimeBudgetCents: null,
    spendCents: 190_400,
    impressions: 92_100,
    clicks: 1_980,
    leads: 4,
    syncedAt: minutesAgo(22),
  },
  {
    id: randomUUID(),
    externalCampaignId: '120210000003',
    name: 'Spring survey offer',
    status: 'paused',
    objective: 'LEAD_GENERATION',
    dailyBudgetCents: 2_500,
    lifetimeBudgetCents: null,
    spendCents: 88_200,
    impressions: 40_120,
    clicks: 720,
    leads: 2,
    syncedAt: minutesAgo(22),
  },
  {
    id: randomUUID(),
    externalCampaignId: '120210000004',
    name: 'Bungalow conversions — test',
    status: 'completed',
    objective: 'OUTCOME_LEADS',
    dailyBudgetCents: null,
    lifetimeBudgetCents: 120_000,
    spendCents: 34_500,
    impressions: 15_200,
    clicks: 260,
    leads: 1,
    syncedAt: minutesAgo(22),
  },
];

const AD_ACCOUNT = {
  id: randomUUID(),
  tenantId: TENANT_ID,
  provider: 'facebook',
  externalAccountId: 'act_10987654321',
  accountName: 'North & Co Lofts — Meta',
  pageId: '104512309871',
  currency: 'GBP',
  timezone: 'Europe/London',
  status: 'active',
  tokenExpiresAt: daysAhead(42),
  lastSyncedAt: minutesAgo(22),
  createdAt: daysAgo(84),
  updatedAt: minutesAgo(22),
};

const LEADS = [
  ['Sarah Mitchell', 'Sarah.Mitchell@example.co.uk', '+447700900123', 'SW12 8QT', 'semi_detached', 'new', 'hot', 12, 520_000, 'within_3_months', 4, 'We are hoping to add a dormer and en-suite before the summer. The house is a 1930s semi — is the loft height likely to work?'],
  ['James Whitfield', 'james.whitfield@example.co.uk', '+447700900211', 'GU7 2LD', 'detached', 'contact_attempted', 'hot', 58, 680_000, 'immediate', 5, 'We have planning permission for a rear dormer and want to start as soon as possible.'],
  ['Priya Raman', 'priya.raman@example.com', '+447700900388', 'N8 7EP', 'terraced', 'qualified', 'warm', 190, 440_000, 'within_6_months', 6, 'Looking at options for a loft room and bathroom. We are still saving but want a quote.'],
  ['Tom Ellery', 'tom.ellery@example.co.uk', '+447700900402', 'KT12 4PZ', 'bungalow', 'new', 'warm', 310, 380_000, 'within_3_months', 7, 'Bungalow loft conversion — need head height checked.'],
  ['Amelia Foster', 'amelia.foster@example.co.uk', '+447700900517', 'SW18 3BT', 'semi_detached', 'qualified', 'hot', 480, 610_000, 'immediate', 8, 'We are ready to instruct. Can someone survey this week?'],
  ['Daniel Okafor', 'daniel.okafor@example.com', '+447700900624', 'E8 4AA', 'flat', 'new', 'cool', 1_500, 220_000, 'within_12_months', 9, 'Just exploring whether our top-floor flat can take a loft.'],
  ['Charlotte Hayes', 'charlotte.hayes@example.co.uk', '+447700900731', 'SE22 9AN', 'terraced', 'contact_attempted', 'warm', 2_100, 470_000, 'within_6_months', 6, 'Would like a rough price for a hip-to-gable conversion.'],
  ['Ben Carter', 'ben.carter@example.com', '+447700900845', 'CR0 2RF', 'flat', 'unqualified', 'cool', 2_900, 150_000, 'beyond_12_months', 9, 'Not sure this is possible — it is a conversion flat.'],
  ['Nadia Hussain', 'nadia.hussain@example.co.uk', '+447700900956', 'TW9 3HP', 'detached', 'converted', 'hot', 4_300, 740_000, 'immediate', 5, 'Deposit paid, survey booked. Thank you!'],
  ['Oliver Grant', 'oliver.grant@example.co.uk', '+447700901067', 'RG41 1AA', 'semi_detached', 'qualified', 'warm', 5_200, 550_000, 'within_3_months', 7, 'Need a quote for a rear dormer with a small Juliet balcony.'],
  ['Grace Bennett', 'grace.bennett@example.com', '+447700901178', 'UB6 7QN', 'other', 'new', 'cool', 7_400, null, 'unknown', 9, 'What sort of properties do you work on?'],
  ['Harry Lawson', 'harry.lawson@example.co.uk', '+447700901289', 'PO9 8DD', 'bungalow', 'contact_attempted', 'warm', 8_100, 410_000, 'within_3_months', 8, 'Bungalow conversion with a new staircase — is that feasible?'],
  ['Meera Shah', 'meera.shah@example.co.uk', '+447700901390', 'HA1 2BQ', 'terraced', 'contact_attempted', 'hot', 9_200, 490_000, 'immediate', 6, 'We want to move quickly; can you call this afternoon?'],
  ['Liam Doyle', 'liam.doyle@example.com', '+447700901401', 'IG1 3BB', 'flat', 'archived', 'cool', 11_000, 180_000, 'beyond_12_months', 9, 'Not proceeding for now.'],
  ['Emma Wright', 'emma.wright@example.co.uk', '+447700901512', 'AL5 2TR', 'semi_detached', 'new', 'warm', 13_000, 520_000, 'within_6_months', 7, 'Planning a loft office and bathroom.'],
  ['Noah Patel', 'noah.patel@example.com', '+447700901623', 'SM1 4QW', 'terraced', 'unqualified', 'cold', 15_000, null, 'unknown', 9, 'How much for a loft conversion?'],
];

const leads = LEADS.map((entry, index) => {
  const [fullName, email, phone, postcode, propertyType, status, warmth, minutes, budget, timeline, campaignIndex, message] = entry;
  const campaign = CAMPAIGNS[campaignIndex] ?? CAMPAIGNS[0];
  return {
    id: `7f0c0000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    tenantId: TENANT_ID,
    adAccountId: AD_ACCOUNT.id,
    source: index % 5 === 4 ? 'website' : 'facebook',
    externalLeadId: `leadgen_${820_000 + index}`,
    formId: `form_${1_200 + campaignIndex}`,
    campaignId: campaign.externalCampaignId,
    adId: `ad_${90_000 + index}`,
    fullName,
    email,
    phone,
    postcode,
    propertyType,
    message,
    status,
    warmth,
    capturedAt: minutesAgo(minutes),
    createdAt: minutesAgo(minutes),
    updatedAt: minutesAgo(Math.max(1, minutes - 4)),
  };
});

const SCORES = [91, 94, 68, 62, 89, 47, 64, 36, 96, 72, 44, 61, 88, 41, 66, 28];
const CONFIDENCE = [100, 100, 85, 85, 100, 85, 70, 85, 100, 100, 70, 85, 100, 85, 85, 70];

const evaluations = leads
  .map((lead, index) => {
    if (index === 10 || index === 14) {
      return null;
    }
    const score = SCORES[index];
    const budget = [520_000, 680_000, 440_000, 380_000, 610_000, 220_000, 470_000, 150_000, 740_000, 550_000, null, 410_000, 490_000, 180_000, 520_000, null][index];
    const warmth = score >= 80 ? 'hot' : score >= 60 ? 'warm' : score >= 40 ? 'cool' : 'cold';
    const qualification = score >= 70 ? 'qualified' : score >= 40 ? 'nurture' : 'disqualified';
    const budgetBand = budget === null ? 'unknown' : budget < 2_000_000 ? 'under_20k' : budget < 4_000_000 ? '20k_40k' : budget < 6_000_000 ? '40k_60k' : '60k_plus';

    return {
      id: `8e1d0000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
      tenantId: TENANT_ID,
      leadId: lead.id,
      propertyType: lead.propertyType === 'other' ? 'other' : lead.propertyType,
      timeline: ['within_3_months', 'immediate', 'within_6_months', 'within_3_months', 'immediate', 'within_12_months', 'within_6_months', 'beyond_12_months', 'immediate', 'within_3_months', 'unknown', 'within_3_months', 'immediate', 'beyond_12_months', 'within_6_months', 'unknown'][index],
      budgetCents: budget,
      budgetBand,
      score,
      confidence: CONFIDENCE[index],
      warmth,
      qualification,
      breakdown: {
        propertyType: { weight: 40, rating: Math.min(1, score / 100 + 0.1), points: Math.round((score / 100) * 40 * 100) / 100 },
        timeline: { weight: 30, rating: 0.8, points: Math.round((score / 100) * 30 * 100) / 100 },
        budget: { weight: 30, rating: 0.75, points: Math.round((score / 100) * 30 * 100) / 100 },
      },
      rationale: `Property ${lead.propertyType} contributed ${Math.round((score / 100) * 40)} of 40 points. Timeline ${['within_3_months', 'immediate', 'within_6_months', 'within_3_months', 'immediate', 'within_12_months', 'within_6_months', 'beyond_12_months', 'immediate', 'within_3_months', 'unknown', 'within_3_months', 'immediate', 'beyond_12_months', 'within_6_months', 'unknown'][index]} contributed 22 of 30 points. Budget ${budget === null ? 'unknown' : `£${Math.round(budget / 100).toLocaleString('en-GB')}`} (${budgetBand}) contributed 24 of 30 points. Rubric rubric-v1 scored ${score} of 100 with ${CONFIDENCE[index]}% criteria confidence: ${qualification}, ${warmth}.`,
      rubricVersion: 'rubric-v1',
      configurationVersion: 3,
      idempotencyKey: null,
      evaluatedAt: lead.capturedAt,
    };
  })
  .filter(Boolean);

const templates = [
  {
    id: '9a2b0000-0000-4000-8000-000000000001',
    tenantId: TENANT_ID,
    code: 'hot_lead_email',
    name: 'Hot lead — personal email',
    channel: 'email',
    status: 'active',
    subject: 'Your {{propertyType}} loft conversion in {{postcode}}',
    body: 'Hi {{firstName}},\n\nThanks for your enquiry about a loft conversion in {{postcode}}. I am {{senderName}} and I look after loft projects across South London.\n\nBased on what you shared, the next step is a free 30-minute survey. Would this week or next suit you better?\n\nBest,\n{{senderName}}',
    variables: ['firstName', 'propertyType', 'postcode', 'senderName'],
    providerTemplateName: null,
    language: 'en',
    version: 4,
    createdAt: daysAgo(40),
    updatedAt: daysAgo(2),
  },
  {
    id: '9a2b0000-0000-4000-8000-000000000002',
    tenantId: TENANT_ID,
    code: 'instant_sms',
    name: 'Instant SMS follow-up',
    channel: 'sms',
    status: 'active',
    subject: null,
    body: 'Hi {{firstName}}, it’s {{senderName}} from North & Co Lofts. Thanks for your {{propertyType}} enquiry — can I call you in the next 10 minutes? Reply STOP to opt out.',
    variables: ['firstName', 'senderName', 'propertyType'],
    providerTemplateName: null,
    language: 'en',
    version: 7,
    createdAt: daysAgo(60),
    updatedAt: daysAgo(1),
  },
  {
    id: '9a2b0000-0000-4000-8000-000000000003',
    tenantId: TENANT_ID,
    code: 'survey_whatsapp',
    name: 'Survey booking — WhatsApp',
    channel: 'whatsapp',
    status: 'active',
    subject: null,
    body: 'Hi {{firstName}}, would you like me to book your free loft survey for {{postcode}}? We have Thursday or Friday available. Reply STOP to opt out.',
    variables: ['firstName', 'postcode'],
    providerTemplateName: 'loft_survey_invite',
    language: 'en',
    version: 2,
    createdAt: daysAgo(21),
    updatedAt: daysAgo(4),
  },
  {
    id: '9a2b0000-0000-4000-8000-000000000004',
    tenantId: TENANT_ID,
    code: 'nurture_email',
    name: 'Nurture — 6 month timeline',
    channel: 'email',
    status: 'draft',
    subject: 'A planning timeline for your {{propertyType}} loft',
    body: 'Hi {{firstName}},\n\nYou mentioned you are thinking about your loft over the next six months. Here is a **realistic timeline**:\n\n- Weeks 1–2: survey and feasibility\n- Weeks 3–6: drawings and planning\n- Weeks 8–14: build\n\nNo pressure — reply when you are ready.\n\n{{senderName}}',
    variables: ['firstName', 'propertyType', 'senderName'],
    providerTemplateName: null,
    language: 'en',
    version: 1,
    createdAt: daysAgo(12),
    updatedAt: daysAgo(12),
  },
  {
    id: '9a2b0000-0000-4000-8000-000000000005',
    tenantId: TENANT_ID,
    code: 'reengagement_sms',
    name: 'Re-engagement SMS',
    channel: 'sms',
    status: 'archived',
    subject: null,
    body: 'Hi {{firstName}}, still considering your loft? Happy to send a fresh quote. Reply STOP to opt out.',
    variables: ['firstName'],
    providerTemplateName: null,
    language: 'en',
    version: 3,
    createdAt: daysAgo(90),
    updatedAt: daysAgo(20),
  },
];

const sequences = [
  {
    id: 'ab3c0000-0000-4000-8000-000000000001',
    tenantId: TENANT_ID,
    code: 'hot_lead_3_touch',
    name: 'Hot lead — 3 touch',
    status: 'active',
    dailyLimit: 50,
    sendingWindow: { startMinute: 480, endMinute: 1_200, timeZone: 'Europe/London' },
    trigger: { minWarmth: 'hot', minQualification: 'qualified' },
    steps: [
      { stepNumber: 1, channel: 'sms', templateId: templates[1].id, delayMinutes: 0 },
      { stepNumber: 2, channel: 'email', templateId: templates[0].id, delayMinutes: 30 },
      { stepNumber: 3, channel: 'whatsapp', templateId: templates[2].id, delayMinutes: 1_440 },
    ],
    createdAt: daysAgo(45),
    updatedAt: daysAgo(2),
  },
  {
    id: 'ab3c0000-0000-4000-8000-000000000002',
    tenantId: TENANT_ID,
    code: 'nurture_6_month',
    name: 'Nurture — 6 month',
    status: 'draft',
    dailyLimit: 30,
    sendingWindow: { startMinute: 540, endMinute: 1_080, timeZone: 'Europe/London' },
    trigger: { minWarmth: 'warm', minQualification: null },
    steps: [
      { stepNumber: 1, channel: 'email', templateId: templates[3].id, delayMinutes: 0 },
      { stepNumber: 2, channel: 'sms', templateId: templates[4].id, delayMinutes: 4_320 },
    ],
    createdAt: daysAgo(11),
    updatedAt: daysAgo(11),
  },
];

const MESSAGE_SEEDS = [
  [0, 'sms', 'delivered', 10, 1, 1, 'Twilio'],
  [0, 'email', 'replied', 6, 1, 2, 'SendGrid'],
  [1, 'sms', 'delivered', 55, 1, 1, 'Twilio'],
  [1, 'whatsapp', 'sent', 40, 1, 3, 'WhatsApp Cloud'],
  [4, 'sms', 'delivered', 470, 1, 1, 'Twilio'],
  [4, 'email', 'delivered', 430, 1, 2, 'SendGrid'],
  [6, 'email', 'delivered', 2_000, 2, 1, 'SendGrid'],
  [8, 'sms', 'replied', 4_200, 1, 1, 'Twilio'],
  [9, 'email', 'delivered', 5_000, 2, 1, 'SendGrid'],
  [12, 'sms', 'failed', 9_000, 1, 1, 'Twilio'],
  [12, 'sms', 'sent', 8_800, 1, 1, 'Twilio'],
  [13, 'email', 'delivered', 10_000, 2, 1, 'SendGrid'],
];

const messages = MESSAGE_SEEDS.map(([leadIndex, channel, status, minutes, sequenceIndex, step, provider], index) => {
  const lead = leads[leadIndex];
  const sequence = sequences[sequenceIndex];
  const base = {
    id: `bc4d0000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    tenantId: TENANT_ID,
    leadId: lead.id,
    channel,
    recipient: channel === 'email' ? lead.email : lead.phone,
    subject: channel === 'email' ? `Your ${lead.propertyType.replace(/_/g, ' ')} loft conversion in ${lead.postcode}` : null,
    body:
      channel === 'email'
        ? `Hi ${lead.fullName.split(' ')[0]},\n\nThanks for your enquiry about a loft conversion in ${lead.postcode}.`
        : `Hi ${lead.fullName.split(' ')[0]}, it’s Alex from North & Co Lofts. Can I call you about your loft?`,
    status,
    templateId: sequences[sequenceIndex]?.steps?.[step - 1]?.templateId ?? null,
    sequenceId: sequence?.id ?? null,
    sequenceStep: step,
    provider,
    providerMessageId: `prov_${randomUUID().slice(0, 12)}`,
    attempts: status === 'failed' ? 5 : 1,
    maxAttempts: 5,
    scheduledFor: minutesAgo(minutes + 1),
    nextAttemptAt: null,
    failureCode: status === 'failed' ? 'PROVIDER_REJECTED' : null,
    failureReason: status === 'failed' ? 'The number is not reachable on the SMS network.' : null,
    sentAt: status === 'queued' ? null : minutesAgo(minutes),
    deliveredAt: ['delivered', 'replied'].includes(status) ? minutesAgo(minutes - 0.5) : null,
    failedAt: status === 'failed' ? minutesAgo(minutes) : null,
    repliedAt: status === 'replied' ? minutesAgo(Math.max(1, minutes - 3)) : null,
    createdAt: minutesAgo(minutes + 2),
    updatedAt: minutesAgo(minutes),
  };
  return base;
});

const plans = [
  {
    code: 'starter',
    name: 'Starter',
    description: 'For sole traders validating their first loft pipeline.',
    unitAmountCents: 4_900,
    currency: 'gbp',
    interval: 'month',
    entitlements: { activeCampaigns: 1, qualifiedLeadsPerMonth: 150, teamSeats: 2 },
  },
  {
    code: 'growth',
    name: 'Growth',
    description: 'For growing contractors running multiple live campaigns.',
    unitAmountCents: 14_900,
    currency: 'gbp',
    interval: 'month',
    entitlements: { activeCampaigns: 5, qualifiedLeadsPerMonth: 750, teamSeats: 8 },
  },
  {
    code: 'scale',
    name: 'Scale',
    description: 'For established teams that need volume and seat headroom.',
    unitAmountCents: 39_900,
    currency: 'gbp',
    interval: 'month',
    entitlements: { activeCampaigns: 20, qualifiedLeadsPerMonth: 3_000, teamSeats: 25 },
  },
];

const billing = {
  tenantId: TENANT_ID,
  tenant: { tenantId: TENANT_ID, status: 'verified', checkedAt: minutesAgo(5), tenantStatus: 'active' },
  subscription: {
    stripeSubscriptionId: 'sub_mock_growth',
    planCode: 'growth',
    status: 'active',
    currentPeriodStart: daysAgo(12),
    currentPeriodEnd: daysAhead(18),
    cancelAtPeriodEnd: false,
  },
  entitlement: { allowed: true, reason: 'active', planCode: 'growth', subscriptionStatus: 'active' },
};

const invoices = [
  { id: randomUUID(), number: 'INV-2041', status: 'paid', currency: 'gbp', amountDueCents: 14_900, amountPaidCents: 14_900, periodStart: daysAgo(42), periodEnd: daysAgo(12), hostedInvoiceUrl: 'https://invoice.stripe.com/mock/2041', invoicePdfUrl: 'https://invoice.stripe.com/mock/2041.pdf', createdAt: daysAgo(42) },
  { id: randomUUID(), number: 'INV-2058', status: 'paid', currency: 'gbp', amountDueCents: 14_900, amountPaidCents: 14_900, periodStart: daysAgo(12), periodEnd: daysAhead(18), hostedInvoiceUrl: 'https://invoice.stripe.com/mock/2058', invoicePdfUrl: 'https://invoice.stripe.com/mock/2058.pdf', createdAt: daysAgo(12) },
  { id: randomUUID(), number: 'INV-2019', status: 'paid', currency: 'gbp', amountDueCents: 9_800, amountPaidCents: 9_800, periodStart: daysAgo(72), periodEnd: daysAgo(42), hostedInvoiceUrl: 'https://invoice.stripe.com/mock/2019', invoicePdfUrl: 'https://invoice.stripe.com/mock/2019.pdf', createdAt: daysAgo(72) },
];

const tenant = {
  id: TENANT_ID,
  slug: 'north-and-co-lofts',
  name: 'North & Co Lofts',
  status: 'active',
  createdAt: daysAgo(120),
  updatedAt: daysAgo(2),
};

let tenantVerification = {
  tenantId: TENANT_ID,
  status: 'verified',
  checkedAt: minutesAgo(5),
  tenantStatus: 'active',
};

const json = (response, status, body) => {
  const payload = JSON.stringify(body);
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(payload),
  });
  response.end(payload);
};

const problem = (response, status, code, detail) =>
  json(response, status, {
    type: 'about:blank',
    title: status === 404 ? 'Not Found' : 'Bad Request',
    status,
    detail,
    instance: '',
    code,
    requestId: randomUUID(),
  });

const readBody = (request) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    request.on('data', (chunk) => chunks.push(chunk));
    request.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('invalid json'));
      }
    });
    request.on('error', reject);
  });

const variablesIn = (text) =>
  Array.from(new Set(Array.from(String(text ?? '').matchAll(/\{\{\s*([a-z][a-zA-Z0-9_]{0,63})\s*\}\}/g)).map((match) => match[1])));

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  const path = url.pathname;
  const method = request.method ?? 'GET';

  await new Promise((resolve) => setTimeout(resolve, 120));

  if (path === '/health/live') {
    return json(response, 200, { status: 'ok', service: 'loft-acquisition-engine', version: '0.1.0', uptimeSeconds: 4321 });
  }

  if (!path.startsWith('/api/v1/')) {
    return problem(response, 404, 'NOT_FOUND', `No route for ${method} ${path}`);
  }

  const api = path.slice('/api/v1'.length);

  if (method === 'GET' && api === '') {
    return json(response, 200, { service: 'loft-acquisition-engine', version: '0.1.0', apiPrefix: '/api/v1', modules: ['tenant', 'billing', 'discovery', 'ai-engine', 'outreach'] });
  }

  // Tenant
  if (method === 'GET' && api === `/tenants/${TENANT_ID}`) {
    return json(response, 200, tenant);
  }
  if (method === 'GET' && api === `/tenants/${TENANT_ID}/verification`) {
    tenantVerification = {
      ...tenantVerification,
      status: tenant.status === 'active' ? 'verified' : 'inactive',
      tenantStatus: tenant.status,
      checkedAt: new Date().toISOString(),
    };
    return json(response, 200, tenantVerification);
  }
  if (method === 'PATCH' && api === `/tenants/${TENANT_ID}`) {
    const body = await readBody(request).catch(() => null);
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    if (name.length < 1 || name.length > 160) {
      return problem(response, 400, 'INVALID_TENANT_NAME', 'name must be 1-160 characters');
    }
    tenant.name = name;
    tenant.updatedAt = new Date().toISOString();
    return json(response, 200, tenant);
  }

  // Discovery
  if (method === 'GET' && api === `/discovery/tenants/${TENANT_ID}/leads`) {
    return json(response, 200, { leads });
  }
  if (method === 'GET' && api === `/discovery/tenants/${TENANT_ID}/ad-accounts`) {
    return json(response, 200, { adAccounts: [AD_ACCOUNT] });
  }
  if (method === 'POST' && api === `/discovery/tenants/${TENANT_ID}/ad-accounts`) {
    const body = await readBody(request);
    const account = {
      ...AD_ACCOUNT,
      id: randomUUID(),
      externalAccountId: body.externalAccountId ?? 'act_10987654322',
      accountName: 'North & Co Lofts — Meta',
      lastSyncedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    return json(response, 201, account);
  }
  if (method === 'DELETE' && api.startsWith(`/discovery/tenants/${TENANT_ID}/ad-accounts/`)) {
    return json(response, 200, { ...AD_ACCOUNT, status: 'revoked', updatedAt: new Date().toISOString() });
  }
  if (method === 'POST' && api === `/discovery/tenants/${TENANT_ID}/campaigns/sync`) {
    CAMPAIGNS.forEach((campaign) => {
      campaign.syncedAt = new Date().toISOString();
    });
    return json(response, 200, { adAccountId: AD_ACCOUNT.id, syncedCampaigns: CAMPAIGNS.length, syncedAt: new Date().toISOString() });
  }
  if (method === 'GET' && api === `/discovery/tenants/${TENANT_ID}/campaigns`) {
    return json(response, 200, { campaigns: CAMPAIGNS });
  }
  if (method === 'PATCH' && /^\/discovery\/tenants\/[^/]+\/campaigns\/[^/]+\/budget$/.test(api)) {
    const body = await readBody(request);
    const externalId = decodeURIComponent(api.split('/')[5]);
    const campaign = CAMPAIGNS.find((entry) => entry.externalCampaignId === externalId);
    if (campaign === undefined) {
      return problem(response, 404, 'CAMPAIGN_NOT_FOUND', 'Campaign not found');
    }
    campaign.dailyBudgetCents = body.dailyBudgetCents;
    return json(response, 200, campaign);
  }

  // AI engine
  if (method === 'GET' && api === `/ai-engine/tenants/${TENANT_ID}/evaluations`) {
    return json(response, 200, { evaluations });
  }
  if (method === 'GET' && api === `/ai-engine/tenants/${TENANT_ID}/analytics/leads`) {
    return json(response, 200, {
      analytics: {
        tenantId: TENANT_ID,
        windowDays: 30,
        generatedAt: new Date().toISOString(),
        totalEvaluations: evaluations.length,
        scoredLeads: evaluations.length,
        averageScore: 64.2,
        warmth: [
          { key: 'hot', count: 4, percentage: 28.6, averageScore: 91 },
          { key: 'warm', count: 5, percentage: 35.7, averageScore: 70 },
          { key: 'cool', count: 4, percentage: 28.6, averageScore: 46 },
          { key: 'cold', count: 1, percentage: 7.1, averageScore: 28 },
        ],
        qualification: [],
        propertyType: [],
        timeline: [],
      },
    });
  }

  // Outreach — templates
  if (method === 'GET' && api === `/outreach/tenants/${TENANT_ID}/templates`) {
    return json(response, 200, { templates });
  }
  if (method === 'POST' && api === `/outreach/tenants/${TENANT_ID}/templates`) {
    const body = await readBody(request);
    const template = {
      id: randomUUID(),
      tenantId: TENANT_ID,
      code: body.code,
      name: body.name,
      channel: body.channel,
      status: body.status ?? 'draft',
      subject: body.subject ?? null,
      body: body.body,
      variables: variablesIn(`${body.subject ?? ''}\n${body.body}`),
      providerTemplateName: body.providerTemplateName ?? null,
      language: body.language ?? 'en',
      version: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    templates.push(template);
    return json(response, 201, { template });
  }
  if (method === 'PUT' && /^\/outreach\/tenants\/[^/]+\/templates\/[^/]+$/.test(api)) {
    const body = await readBody(request);
    const id = api.split('/').pop();
    const template = templates.find((entry) => entry.id === id);
    if (template === undefined) {
      return problem(response, 404, 'TEMPLATE_NOT_FOUND', 'Template not found');
    }
    if (body.expectedVersion !== template.version) {
      return problem(response, 409, 'TEMPLATE_VERSION_CONFLICT', 'The template was edited elsewhere');
    }
    Object.assign(template, {
      name: body.name,
      subject: body.subject ?? null,
      body: body.body,
      variables: variablesIn(`${body.subject ?? ''}\n${body.body}`),
      providerTemplateName: body.providerTemplateName ?? null,
      language: body.language ?? 'en',
      status: body.status ?? template.status,
      version: template.version + 1,
      updatedAt: new Date().toISOString(),
    });
    return json(response, 200, { template });
  }
  if (method === 'DELETE' && /^\/outreach\/tenants\/[^/]+\/templates\/[^/]+$/.test(api)) {
    const id = api.split('/').pop();
    const template = templates.find((entry) => entry.id === id);
    if (template === undefined) {
      return problem(response, 404, 'TEMPLATE_NOT_FOUND', 'Template not found');
    }
    template.status = 'archived';
    return json(response, 200, { template });
  }

  // Outreach — sequences
  if (method === 'GET' && api === `/outreach/tenants/${TENANT_ID}/sequences`) {
    return json(response, 200, { sequences });
  }
  if (method === 'POST' && api === `/outreach/tenants/${TENANT_ID}/sequences`) {
    const body = await readBody(request);
    const sequence = {
      id: randomUUID(),
      tenantId: TENANT_ID,
      code: body.code,
      name: body.name,
      status: body.status ?? 'draft',
      dailyLimit: body.dailyLimit ?? 50,
      sendingWindow: body.sendingWindow ?? { startMinute: 480, endMinute: 1_200, timeZone: 'Europe/London' },
      trigger: body.trigger ?? { minWarmth: null, minQualification: null },
      steps: (body.steps ?? []).map((step, index) => ({ stepNumber: index + 1, ...step })),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    sequences.push(sequence);
    return json(response, 201, { sequence });
  }
  if (method === 'POST' && /^\/outreach\/tenants\/[^/]+\/sequences\/[^/]+\/status$/.test(api)) {
    const body = await readBody(request);
    const id = api.split('/')[5];
    const sequence = sequences.find((entry) => entry.id === id);
    if (sequence === undefined) {
      return problem(response, 404, 'SEQUENCE_NOT_FOUND', 'Sequence not found');
    }
    sequence.status = body.action === 'activate' ? 'active' : body.action === 'pause' ? 'paused' : 'archived';
    sequence.updatedAt = new Date().toISOString();
    return json(response, 200, { sequence });
  }

  // Outreach — messages & follow-ups
  if (method === 'GET' && api === `/outreach/tenants/${TENANT_ID}/messages`) {
    const leadId = url.searchParams.get('leadId');
    const status = url.searchParams.get('status');
    const filtered = messages.filter((message) => (leadId === null || message.leadId === leadId) && (status === null || message.status === status));
    return json(response, 200, { messages: filtered });
  }
  if (method === 'POST' && /^\/outreach\/tenants\/[^/]+\/leads\/[^/]+\/follow-ups$/.test(api)) {
    const body = await readBody(request);
    const leadId = api.split('/')[5];
    const lead = leads.find((entry) => entry.id === leadId);
    if (lead === undefined) {
      return problem(response, 404, 'LEAD_NOT_FOUND', 'Lead not found');
    }
    if (body.templateId !== undefined && body.templateId !== null) {
      const template = templates.find((entry) => entry.id === body.templateId);
      if (template === undefined) {
        return problem(response, 404, 'TEMPLATE_NOT_FOUND', 'Template not found');
      }
      if (template.status !== 'active') {
        return problem(response, 409, 'TEMPLATE_NOT_SENDABLE', 'Template is not active');
      }
    }
    if (body.templateId !== undefined && body.templateId !== null && body.body !== undefined && body.body !== null) {
      return problem(response, 400, 'INVALID_MESSAGE_INPUT', 'Provide either templateId or inline copy, not both');
    }
    const channel = body.channel ?? templates.find((entry) => entry.id === body.templateId)?.channel ?? 'email';
    const message = {
      id: randomUUID(),
      tenantId: TENANT_ID,
      leadId,
      channel,
      recipient: channel === 'email' ? lead.email : lead.phone,
      subject: channel === 'email' ? (body.subject ?? 'Your loft enquiry') : null,
      body: body.body ?? templates.find((entry) => entry.id === body.templateId)?.body ?? 'Message',
      status: 'sent',
      templateId: body.templateId ?? null,
      sequenceId: null,
      sequenceStep: null,
      provider: channel === 'email' ? 'SendGrid' : channel === 'sms' ? 'Twilio' : 'WhatsApp Cloud',
      providerMessageId: `prov_${randomUUID().slice(0, 12)}`,
      attempts: 1,
      maxAttempts: 5,
      scheduledFor: new Date().toISOString(),
      nextAttemptAt: null,
      failureCode: null,
      failureReason: null,
      sentAt: new Date().toISOString(),
      deliveredAt: null,
      failedAt: null,
      repliedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    messages.unshift(message);
    return json(response, 201, { message, dispatched: true, replayed: false });
  }

  // Billing
  if (method === 'GET' && api === '/billing/plans') {
    return json(response, 200, { plans });
  }
  if (method === 'GET' && api === `/billing/tenants/${TENANT_ID}`) {
    return json(response, 200, billing);
  }
  if (method === 'GET' && api === `/billing/tenants/${TENANT_ID}/entitlement`) {
    return json(response, 200, billing.entitlement);
  }
  if (method === 'GET' && api === `/billing/tenants/${TENANT_ID}/invoices`) {
    return json(response, 200, { invoices });
  }
  if (method === 'POST' && api === `/billing/tenants/${TENANT_ID}/checkout`) {
    const body = await readBody(request);
    return json(response, 201, { sessionId: `cs_mock_${randomUUID().slice(0, 8)}`, url: 'https://checkout.stripe.com/c/pay/mock', planCode: body.planCode });
  }

  return problem(response, 404, 'NOT_FOUND', `No mock route for ${method} ${api}`);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`[mock-gateway] listening on http://127.0.0.1:${port}`);
  console.log(`[mock-gateway] tenant ${TENANT_ID} · ${leads.length} leads · ${evaluations.length} evaluations`);
  console.log('[mock-gateway] point the dashboard at it with API_BASE_URL=http://127.0.0.1:' + port);
});
