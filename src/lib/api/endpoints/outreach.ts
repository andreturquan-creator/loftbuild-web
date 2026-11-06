import type { ApiClient } from '../http';
import type {
  Channel,
  CreateSequenceInput,
  CreateTemplateInput,
  DeliveryState,
  MessageTemplate,
  OutboundMessage,
  Sequence,
  TemplateStatus,
  TriggerFollowUpInput,
  TriggerFollowUpResult,
  UpdateTemplateInput,
} from '../types';

export interface ListTemplatesResponse {
  readonly templates: readonly MessageTemplate[];
}

export interface TemplateResponse {
  readonly template: MessageTemplate;
}

export interface ListSequencesResponse {
  readonly sequences: readonly Sequence[];
}

export interface SequenceResponse {
  readonly sequence: Sequence;
}

export interface ListMessagesResponse {
  readonly messages: readonly OutboundMessage[];
}

export interface ListTemplatesQuery {
  readonly channel?: Channel;
  readonly status?: TemplateStatus;
  readonly limit?: number;
}

export interface ListSequencesQuery {
  readonly status?: Sequence['status'];
  readonly limit?: number;
}

export interface ListMessagesQuery {
  readonly status?: DeliveryState;
  readonly leadId?: string;
  readonly sequenceId?: string;
  readonly limit?: number;
}

export function outreachApi(client: ApiClient) {
  const base = (tenantId: string): string =>
    `/outreach/tenants/${encodeURIComponent(tenantId)}`;

  return {
    listTemplates(tenantId: string, query: ListTemplatesQuery = {}): Promise<ListTemplatesResponse> {
      return client.get<ListTemplatesResponse>(`${base(tenantId)}/templates`, { query });
    },

    getTemplate(tenantId: string, templateId: string): Promise<TemplateResponse> {
      return client.get<TemplateResponse>(
        `${base(tenantId)}/templates/${encodeURIComponent(templateId)}`,
      );
    },

    createTemplate(tenantId: string, input: CreateTemplateInput): Promise<TemplateResponse> {
      return client.post<TemplateResponse>(`${base(tenantId)}/templates`, { body: input });
    },

    updateTemplate(
      tenantId: string,
      templateId: string,
      input: UpdateTemplateInput,
    ): Promise<TemplateResponse> {
      return client.put<TemplateResponse>(
        `${base(tenantId)}/templates/${encodeURIComponent(templateId)}`,
        { body: input },
      );
    },

    archiveTemplate(tenantId: string, templateId: string): Promise<TemplateResponse> {
      return client.delete<TemplateResponse>(
        `${base(tenantId)}/templates/${encodeURIComponent(templateId)}`,
      );
    },

    listSequences(tenantId: string, query: ListSequencesQuery = {}): Promise<ListSequencesResponse> {
      return client.get<ListSequencesResponse>(`${base(tenantId)}/sequences`, { query });
    },

    getSequence(tenantId: string, sequenceId: string): Promise<SequenceResponse> {
      return client.get<SequenceResponse>(
        `${base(tenantId)}/sequences/${encodeURIComponent(sequenceId)}`,
      );
    },

    createSequence(tenantId: string, input: CreateSequenceInput): Promise<SequenceResponse> {
      return client.post<SequenceResponse>(`${base(tenantId)}/sequences`, { body: input });
    },

    updateSequenceStatus(
      tenantId: string,
      sequenceId: string,
      action: 'activate' | 'pause' | 'archive',
    ): Promise<SequenceResponse> {
      return client.post<SequenceResponse>(
        `${base(tenantId)}/sequences/${encodeURIComponent(sequenceId)}/status`,
        { body: { action } },
      );
    },

    triggerFollowUp(
      tenantId: string,
      leadId: string,
      input: TriggerFollowUpInput,
      idempotencyKey?: string,
    ): Promise<TriggerFollowUpResult> {
      return client.post<TriggerFollowUpResult>(
        `${base(tenantId)}/leads/${encodeURIComponent(leadId)}/follow-ups`,
        {
          body: input,
          ...(idempotencyKey === undefined ? {} : { idempotencyKey }),
        },
      );
    },

    listMessages(tenantId: string, query: ListMessagesQuery = {}): Promise<ListMessagesResponse> {
      return client.get<ListMessagesResponse>(`${base(tenantId)}/messages`, { query });
    },

    getMessage(tenantId: string, messageId: string): Promise<{ readonly message: OutboundMessage }> {
      return client.get(`${base(tenantId)}/messages/${encodeURIComponent(messageId)}`);
    },
  };
}

export type OutreachApi = ReturnType<typeof outreachApi>;
