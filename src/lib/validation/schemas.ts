import { z } from 'zod';

/**
 * Client-side validation mirrors the gateway's Zod schemas, but the gateway
 * remains authoritative. Every `superRefine` here encodes a rule the backend
 * enforces and the UI would otherwise discover only after a round-trip.
 */

export const CHANNEL_VALUES = ['email', 'sms', 'whatsapp'] as const;

export const OUTREACH_CODE_PATTERN = /^[a-z][a-z0-9_.-]{1,63}$/;
export const PROVIDER_TEMPLATE_PATTERN = /^[a-z0-9_]{1,512}$/;
export const LANGUAGE_PATTERN = /^[a-z]{2}(?:_[A-Z]{2})?$/;

export const ALLOWED_VARIABLES = [
  'firstName',
  'fullName',
  'postcode',
  'propertyType',
  'warmth',
  'senderName',
  'score',
  'qualification',
  'timeline',
  'budgetBand',
] as const;

/** Variables the manual follow-up endpoint always populates. */
export const MANUAL_VARIABLES = ['firstName', 'fullName', 'postcode', 'propertyType', 'warmth', 'senderName'] as const;

/** Variables only available to automated sequence sends. */
export const SEQUENCE_ONLY_VARIABLES = ['score', 'qualification', 'timeline', 'budgetBand'] as const;

export interface PlaceholderIssue {
  readonly kind: 'unbalanced' | 'invalid' | 'unknown' | 'unsupported-manual';
  readonly token: string;
  readonly message: string;
}

export function inspectPlaceholders(text: string): readonly PlaceholderIssue[] {
  const issues: PlaceholderIssue[] = [];

  const openCount = (text.match(/\{\{/g) ?? []).length;
  const closeCount = (text.match(/\}\}/g) ?? []).length;
  if (openCount !== closeCount) {
    issues.push({
      kind: 'unbalanced',
      token: '{{',
      message: 'Unbalanced placeholder braces — use the form {{variable}}.',
    });
  }

  const pattern = /\{\{\s*([^}]*?)\s*\}\}/g;
  for (const match of text.matchAll(pattern)) {
    const name = match[1] ?? '';
    if (!/^[a-z][a-zA-Z0-9_]{0,63}$/.test(name)) {
      issues.push({
        kind: 'invalid',
        token: `{{${name}}}`,
        message: `"{{${name}}}" is not a valid variable name.`,
      });
      continue;
    }
    if (!(ALLOWED_VARIABLES as readonly string[]).includes(name)) {
      issues.push({
        kind: 'unknown',
        token: `{{${name}}}`,
        message: `Unknown variable "{{${name}}}".`,
      });
      continue;
    }
    if ((SEQUENCE_ONLY_VARIABLES as readonly string[]).includes(name)) {
      issues.push({
        kind: 'unsupported-manual',
        token: `{{${name}}}`,
        message: `"{{${name}}}" is only populated by automated sequence sends, not manual follow-ups.`,
      });
    }
  }

  return issues;
}

/* -------------------------------------------------------------------------- */
/* Manual follow-up                                                           */
/* -------------------------------------------------------------------------- */

export const manualOutreachSchema = z
  .object({
    channel: z.enum(CHANNEL_VALUES),
    templateId: z.string().optional(),
    subject: z.string().trim().max(200).optional(),
    body: z.string().max(20_000).optional(),
  })
  .superRefine((value, context) => {
    const hasTemplate = value.templateId !== undefined && value.templateId.length > 0;
    const hasInline = (value.body ?? '').trim().length > 0 || (value.subject ?? '').trim().length > 0;

    if (!hasTemplate && (value.body ?? '').trim().length === 0) {
      context.addIssue({
        code: 'custom',
        path: ['body'],
        message: 'Choose a template or write a message body.',
      });
    }

    if (hasTemplate && hasInline) {
      context.addIssue({
        code: 'custom',
        path: ['body'],
        message: 'Use a template or inline copy — the gateway rejects both together.',
      });
    }

    if (!hasTemplate && value.channel === 'email' && (value.subject ?? '').trim().length === 0) {
      context.addIssue({
        code: 'custom',
        path: ['subject'],
        message: 'Email messages require a subject.',
      });
    }

    if (!hasTemplate && value.channel !== 'email' && (value.subject ?? '').trim().length > 0) {
      context.addIssue({
        code: 'custom',
        path: ['subject'],
        message: 'Only email carries a subject line.',
      });
    }
  });

export type ManualOutreachValues = z.infer<typeof manualOutreachSchema>;

export const bulkOutreachSchema = z.object({
  channel: z.enum(CHANNEL_VALUES),
  templateId: z.uuid({ message: 'Select a template.' }),
});

export type BulkOutreachValues = z.infer<typeof bulkOutreachSchema>;

/* -------------------------------------------------------------------------- */
/* Templates                                                                  */
/* -------------------------------------------------------------------------- */

const templateBase = z.object({
  name: z.string().trim().min(1, 'Name is required.').max(120),
  channel: z.enum(CHANNEL_VALUES),
  subject: z.string().trim().max(200).optional(),
  body: z.string().min(1, 'Body is required.').max(20_000),
  providerTemplateName: z.string().trim().max(512).optional(),
  language: z
    .string()
    .regex(LANGUAGE_PATTERN, 'Use a language code such as en or en_GB.')
    .optional(),
  status: z.enum(['draft', 'active']).optional(),
});

function refineTemplate(
  value: {
    channel: (typeof CHANNEL_VALUES)[number];
    subject?: string | undefined;
    body: string;
    providerTemplateName?: string | undefined;
  },
  context: z.RefinementCtx,
): void {
  const hasSubject = (value.subject ?? '').trim().length > 0;

  const bodyLimit = value.channel === 'email' ? 20_000 : value.channel === 'sms' ? 1_600 : 1_024;
  if (value.body.length > bodyLimit) {
    context.addIssue({
      code: 'custom',
      path: ['body'],
      message: `${value.channel.toUpperCase()} bodies are limited to ${bodyLimit.toLocaleString('en-GB')} characters.`,
    });
  }

  if (value.channel === 'email' && !hasSubject) {
    context.addIssue({ code: 'custom', path: ['subject'], message: 'Email requires a subject.' });
  }

  if (value.channel !== 'email' && hasSubject) {
    context.addIssue({
      code: 'custom',
      path: ['subject'],
      message: 'Only email supports a subject line.',
    });
  }

  if (value.channel === 'whatsapp' && (value.providerTemplateName ?? '').trim().length === 0) {
    context.addIssue({
      code: 'custom',
      path: ['providerTemplateName'],
      message: 'WhatsApp business messages need an approved provider template name.',
    });
  }

  if (
    (value.providerTemplateName ?? '').trim().length > 0 &&
    !PROVIDER_TEMPLATE_PATTERN.test((value.providerTemplateName ?? '').trim())
  ) {
    context.addIssue({
      code: 'custom',
      path: ['providerTemplateName'],
      message: 'Use lowercase letters, digits and underscores only.',
    });
  }

  for (const issue of inspectPlaceholders(`${value.subject ?? ''}\n${value.body}`)) {
    if (issue.kind !== 'unsupported-manual') {
      context.addIssue({ code: 'custom', path: ['body'], message: issue.message });
    }
  }
}

export const templateSchema = templateBase.superRefine(refineTemplate);

export type TemplateValues = z.infer<typeof templateSchema>;

export const createTemplateSchema = templateBase
  .extend({
    code: z
      .string()
      .trim()
      .regex(OUTREACH_CODE_PATTERN, 'Start with a letter; use a-z, 0-9, _ . - (2–64 chars).'),
  })
  .superRefine(refineTemplate);

export type CreateTemplateValues = z.infer<typeof createTemplateSchema>;

/* -------------------------------------------------------------------------- */
/* Sequences                                                                  */
/* -------------------------------------------------------------------------- */

export const sequenceStepSchema = z.object({
  channel: z.enum(CHANNEL_VALUES),
  templateId: z.uuid({ message: 'Select a template for this step.' }),
  delayMinutes: z
    .number()
    .int('Whole minutes only.')
    .min(0)
    .max(10_080, 'A step cannot wait longer than 7 days.'),
});

export const sequenceSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(OUTREACH_CODE_PATTERN, 'Start with a letter; use a-z, 0-9, _ . - (2–64 chars).'),
  name: z.string().trim().min(1, 'Name is required.').max(120),
  steps: z.array(sequenceStepSchema).min(1, 'Add at least one step.').max(10, 'At most 10 steps.'),
  dailyLimit: z.number().int().min(1).max(500).optional(),
  startMinute: z.number().int().min(0).max(1_439),
  endMinute: z.number().int().min(0).max(1_439),
  timeZone: z.string().trim().min(1).max(64),
  minWarmth: z.enum(['hot', 'warm', 'cool', 'cold']).optional(),
  minQualification: z.enum(['qualified', 'nurture', 'disqualified']).optional(),
  status: z.enum(['draft', 'active']).optional(),
});

export type SequenceValues = z.infer<typeof sequenceSchema>;

/* -------------------------------------------------------------------------- */
/* Discovery                                                                  */
/* -------------------------------------------------------------------------- */

export const connectAdAccountFormSchema = z.object({
  code: z.string().min(1, 'Paste the authorization code.').max(4_096),
  redirectUri: z.url({ message: 'Enter the exact redirect URI used in the OAuth flow.' }).max(2_048),
  externalAccountId: z
    .string()
    .trim()
    .optional()
    .refine((value) => value === undefined || value === '' || /^act_[0-9]{5,32}$/.test(value), {
      message: 'Use the act_1234567890 format.',
    }),
  pageId: z
    .string()
    .trim()
    .optional()
    .refine((value) => value === undefined || value === '' || /^[0-9]{5,32}$/.test(value), {
      message: 'Page IDs are numeric.',
    }),
});

export type ConnectAdAccountValues = z.infer<typeof connectAdAccountFormSchema>;

/* -------------------------------------------------------------------------- */
/* Workspace settings                                                         */
/* -------------------------------------------------------------------------- */

/** Mirrors `RenameTenantBody` in the tenant HTTP adapter (1–160 characters). */
export const organizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Workspace name is required.')
    .max(160, 'Keep the workspace name under 160 characters.'),
});

export type OrganizationValues = z.infer<typeof organizationSchema>;
