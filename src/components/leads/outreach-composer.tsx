'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CircleAlert, Loader2, Send, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { api, ApiError } from '@/lib/api/browser';
import type { Channel, Lead, MessageTemplate } from '@/lib/api/types';
import { CHANNEL_META } from '@/lib/presentation';
import { queryKeys, useTemplatesQuery } from '@/hooks/queries';
import {
  MANUAL_VARIABLES,
  manualOutreachSchema,
  type ManualOutreachValues,
} from '@/lib/validation/schemas';
import { cn } from '@/lib/utils';
import { useSession } from '@/providers/session-provider';

function applyApiError(error: unknown, setError: (path: string, message: string) => void): string {
  if (error instanceof ApiError) {
    for (const [path, message] of Object.entries(error.fieldErrors())) {
      setError(path, message);
    }
    const metaField =
      typeof error.problem.meta === 'object' &&
      error.problem.meta !== null &&
      typeof (error.problem.meta as Record<string, unknown>).field === 'string'
        ? ((error.problem.meta as Record<string, unknown>).field as string)
        : undefined;
    if (metaField !== undefined) {
      setError(metaField, error.problem.detail);
    }
    return error.problem.detail;
  }
  return 'The message could not be queued. Try again.';
}

export function OutreachComposer({ lead }: { readonly lead: Lead }) {
  const { user } = useSession();
  const queryClient = useQueryClient();
  const templatesQuery = useTemplatesQuery();
  const templates = templatesQuery.data ?? [];
  const idempotencyKey = useRef(globalThis.crypto.randomUUID());
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const form = useForm<ManualOutreachValues>({
    resolver: zodResolver(manualOutreachSchema),
    defaultValues: {
      channel: 'email',
      templateId: '',
      subject: '',
      body: '',
    },
  });

  const channel = form.watch('channel');
  const templateId = form.watch('templateId') ?? '';
  const body = form.watch('body') ?? '';
  const bodyField = form.register('body');
  const selectedTemplate = templates.find((template) => template.id === templateId);
  const channelTemplates = templates.filter(
    (template) => template.channel === channel && template.status === 'active',
  );
  const mode = templateId === '' ? 'custom' : templateId;

  useEffect(() => {
    form.reset({ channel: 'email', templateId: '', subject: '', body: '' });
  }, [lead.id, form]);

  const mutation = useMutation({
    mutationFn: async (values: ManualOutreachValues) => {
      const hasTemplate = values.templateId !== undefined && values.templateId.length > 0;
      const input = hasTemplate
        ? { templateId: values.templateId ?? null }
        : {
            channel: values.channel,
            subject: values.channel === 'email' ? (values.subject ?? '') : null,
            body: values.body ?? '',
          };
      return api.outreach.triggerFollowUp(user.tenantId, lead.id, input, idempotencyKey.current);
    },
    onSuccess: (result) => {
      idempotencyKey.current = globalThis.crypto.randomUUID();
      form.reset({ channel, templateId: '', subject: '', body: '' });
      void queryClient.invalidateQueries({ queryKey: queryKeys.messages(user.tenantId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.messages(user.tenantId, lead.id) });
      toast.success(result.dispatched ? 'Message dispatched' : 'Message queued', {
        description: result.dispatched
          ? 'The provider accepted it inside the speed-to-lead window.'
          : 'It will send at the next allowed window, respecting quiet hours and daily limits.',
      });
    },
    onError: (error) => {
      const message = applyApiError(error, (path, fieldMessage) => {
        form.setError(path as 'body' | 'subject' | 'channel' | 'templateId', {
          type: 'server',
          message: fieldMessage,
        });
      });
      toast.error('Could not send the message', { description: message });
    },
  });

  const insertVariable = (name: string): void => {
    const element = textareaRef.current;
    const token = `{{${name}}}`;
    const start = element?.selectionStart ?? body.length;
    const end = element?.selectionEnd ?? start;
    const next = `${body.slice(0, start)}${token}${body.slice(end)}`;
    form.setValue('body', next, { shouldValidate: true });
    requestAnimationFrame(() => {
      element?.focus();
      element?.setSelectionRange(start + token.length, start + token.length);
    });
  };

  if (lead.email === null && lead.phone === null) {
    return (
      <p className="rounded-md border border-amber-400/20 bg-amber-400/8 px-3 py-2 text-[11px] text-amber-200">
        This lead has no email or phone number, so no channel can reach it.
      </p>
    );
  }

  return (
    <form
      className="space-y-3.5"
      onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
      noValidate
    >
      <div>
        <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">
          Channel
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {(Object.keys(CHANNEL_META) as Channel[]).map((value) => {
            const meta = CHANNEL_META[value];
            const Icon = meta.icon;
            const active = channel === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => {
                  form.setValue('channel', value, { shouldValidate: true });
                  if (selectedTemplate !== undefined && selectedTemplate.channel !== value) {
                    form.setValue('templateId', '');
                  }
                }}
                className={cn(
                  'flex flex-col items-center gap-1 rounded-md border px-2 py-2 text-[11px] transition-colors',
                  active
                    ? 'border-primary/40 bg-primary/12 text-white'
                    : 'border-white/8 bg-white/[0.02] text-slate-400 hover:border-white/16 hover:text-slate-200',
                )}
                aria-pressed={active}
              >
                <Icon className="size-3.5" style={{ color: active ? meta.hex : undefined }} />
                {meta.label}
              </button>
            );
          })}
        </div>
      </div>

      <Field label="Message source" htmlFor="outreach-template">
        <Select
          value={mode}
          onValueChange={(value) => {
            form.setValue('templateId', value === 'custom' ? '' : value, { shouldValidate: true });
            form.clearErrors(['body', 'subject']);
          }}
        >
          <SelectTrigger id="outreach-template">
            <SelectValue placeholder="Choose a template" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="custom">Custom message</SelectItem>
            {channelTemplates.map((template) => (
              <SelectItem key={template.id} value={template.id}>
                {template.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      {channelTemplates.length === 0 ? (
        <p className="flex items-start gap-1.5 rounded-md border border-white/8 bg-white/[0.02] px-2.5 py-2 text-[10px] leading-relaxed text-slate-500">
          <CircleAlert className="mt-px size-3 shrink-0 text-slate-500" />
          No active {CHANNEL_META[channel].label} templates yet.
          <Link href="/dashboard/outreach" className="text-primary-soft underline-offset-2 hover:underline">
            Create one
          </Link>
        </p>
      ) : null}

      {selectedTemplate === undefined ? (
        <>
          {channel === 'email' ? (
            <Field
              label="Subject"
              htmlFor="outreach-subject"
              required
              error={form.formState.errors.subject?.message}
            >
              <Input
                id="outreach-subject"
                placeholder="Your loft conversion enquiry"
                {...form.register('subject')}
              />
            </Field>
          ) : null}

          <Field
            label="Message"
            htmlFor="outreach-body"
            required
            error={form.formState.errors.body?.message}
            hint={`${body.length} chars`}
          >
            <Textarea
              id="outreach-body"
              rows={6}
              placeholder={`Hi {{firstName}}, thanks for your enquiry about your {{propertyType}}…`}
              aria-invalid={form.formState.errors.body !== undefined}
              {...bodyField}
              ref={(node) => {
                bodyField.ref(node);
                textareaRef.current = node;
              }}
            />
          </Field>

          <div className="flex flex-wrap gap-1">
            {MANUAL_VARIABLES.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => insertVariable(name)}
                className="rounded-full border border-white/8 bg-white/[0.03] px-2 py-0.5 font-mono text-[9px] text-slate-400 transition-colors hover:border-primary/30 hover:text-primary-soft"
              >
                {`{{${name}}}`}
              </button>
            ))}
          </div>
        </>
      ) : (
        <TemplatePreview template={selectedTemplate} />
      )}

      <FormError message={form.formState.errors.root?.message} />

      <div className="flex items-center justify-between gap-3 pt-0.5">
        <p className="text-[10px] leading-tight text-slate-600">
          {lead.warmth === 'hot' ? 'Hot lead — send immediately.' : 'Respects quiet hours and daily limits.'}
        </p>
        <Button type="submit" size="sm" disabled={mutation.isPending}>
          {mutation.isPending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Send className="size-3.5" />
          )}
          {mutation.isPending ? 'Queueing…' : `Send ${CHANNEL_META[channel].label}`}
        </Button>
      </div>
    </form>
  );
}

function TemplatePreview({ template }: { readonly template: MessageTemplate }) {
  return (
    <div className="space-y-2 rounded-lg border border-white/8 bg-black/25 p-3">
      <div className="flex items-center justify-between">
        <Badge variant="primary" className="gap-1">
          <Sparkles className="size-2.5" />
          {template.name}
        </Badge>
        <span className="text-[9px] text-slate-500">v{template.version}</span>
      </div>
      {template.subject === null ? null : (
        <p className="text-[11px] font-medium text-slate-200">{template.subject}</p>
      )}
      <p className="whitespace-pre-wrap text-[11px] leading-relaxed text-slate-400">{template.body}</p>
      {template.variables.length === 0 ? (
        <p className="text-[9px] text-slate-600">No variables — sends verbatim.</p>
      ) : (
        <div className="flex flex-wrap gap-1 border-t border-white/6 pt-2">
          {template.variables.map((name) => (
            <span
              key={name}
              className="rounded-full border border-white/8 bg-white/4 px-1.5 py-0.5 font-mono text-[8px] text-slate-400"
            >
              {`{{${name}}}`}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
