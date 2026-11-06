'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Archive, FileText, Loader2, Mail, MessageCircle, MessageSquare, Save, TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import type { Channel, MessageTemplate } from '@/lib/api/types';
import { queryKeys } from '@/hooks/queries';
import {
  ALLOWED_VARIABLES,
  createTemplateSchema,
  inspectPlaceholders,
  type CreateTemplateValues,
} from '@/lib/validation/schemas';
import { CHANNEL_META, TEMPLATE_STATUS_BADGE } from '@/lib/presentation';
import { cn } from '@/lib/utils';
import { useSession } from '@/providers/session-provider';
import { MarkdownPreview, applySampleValues } from './preview';

const CHANNEL_LIMITS: Readonly<Record<Channel, number>> = {
  email: 20_000,
  sms: 1_600,
  whatsapp: 1_024,
};

const VARIABLE_HINTS: Readonly<Record<string, string>> = {
  firstName: 'First name, or “there” when absent',
  fullName: 'Full name on the enquiry',
  postcode: 'UK postcode, or “your area”',
  propertyType: 'Humanised property type',
  warmth: 'hot · warm · cool · cold',
  senderName: 'Configured sender display name',
  score: 'AI score (automated sends only)',
  qualification: 'qualified · nurture · disqualified',
  timeline: 'Humanised timeline',
  budgetBand: 'Humanised budget band',
};

const DEFAULTS: CreateTemplateValues = {
  code: '',
  name: '',
  channel: 'email',
  subject: '',
  body: '',
  providerTemplateName: '',
  language: 'en',
  status: 'draft',
};

export function TemplateEditor({
  template,
  onArchived,
  onSaved,
}: {
  readonly template: MessageTemplate | null;
  readonly onArchived: () => void;
  readonly onSaved: (template: MessageTemplate) => void;
}) {
  const { user, can } = useSession();
  const queryClient = useQueryClient();
  const canManage = can('outreach:manage');
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const [archiveOpen, setArchiveOpen] = useState(false);

  const form = useForm<CreateTemplateValues>({
    resolver: zodResolver(createTemplateSchema),
    defaultValues: DEFAULTS,
  });

  useEffect(() => {
    if (template === null) {
      form.reset(DEFAULTS);
    } else {
      form.reset({
        code: template.code,
        name: template.name,
        channel: template.channel,
        subject: template.subject ?? '',
        body: template.body,
        providerTemplateName: template.providerTemplateName ?? '',
        language: template.language,
        status: template.status === 'archived' ? 'draft' : template.status,
      });
    }
    // `form` is stable; template identity drives the reset.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [template?.id, template?.version, template === null]);

  const channel = form.watch('channel');
  const body = form.watch('body');
  const subject = form.watch('subject') ?? '';
  const readOnly = template?.status === 'archived' || !canManage;
  const issues = inspectPlaceholders(`${subject}\n${body}`);
  const sequenceOnly = issues.filter((issue) => issue.kind === 'unsupported-manual');
  const bodyLimit = CHANNEL_LIMITS[channel];

  const saveMutation = useMutation({
    mutationFn: async (values: CreateTemplateValues) => {
      const subjectValue = values.channel === 'email' ? (values.subject ?? '').trim() : null;
      const providerTemplateName =
        values.channel === 'whatsapp' ? (values.providerTemplateName ?? '').trim() : null;

      if (template === null) {
        return api.outreach.createTemplate(user.tenantId, {
          code: values.code,
          name: values.name,
          channel: values.channel,
          body: values.body,
          subject: subjectValue,
          providerTemplateName,
          language: values.language ?? 'en',
          status: values.status ?? 'draft',
        });
      }

      return api.outreach.updateTemplate(user.tenantId, template.id, {
        expectedVersion: template.version,
        name: values.name,
        body: values.body,
        subject: subjectValue,
        providerTemplateName,
        language: values.language ?? 'en',
        status: values.status ?? 'draft',
      });
    },
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.templates(user.tenantId) });
      toast.success(template === null ? 'Template created' : 'Template updated', {
        description: `${result.template.name} · v${result.template.version} · ${result.template.status}`,
      });
      onSaved(result.template);
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        const fields = error.fieldErrors();
        for (const [path, message] of Object.entries(fields)) {
          form.setError(path as keyof CreateTemplateValues, { type: 'server', message });
        }
        if (error.code === 'TEMPLATE_VERSION_CONFLICT' || error.status === 409) {
          toast.warning('Template changed elsewhere', {
            description: 'Reloading the latest version before you retry.',
          });
          void queryClient.invalidateQueries({ queryKey: queryKeys.templates(user.tenantId) });
          return;
        }
        toast.error('Could not save the template', { description: error.problem.detail });
        return;
      }
      toast.error('Could not save the template');
    },
  });

  const archiveMutation = useMutation({
    mutationFn: async () => {
      if (template === null) {
        throw new Error('No template selected');
      }
      return api.outreach.archiveTemplate(user.tenantId, template.id);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.templates(user.tenantId) });
      toast.success('Template archived');
      setArchiveOpen(false);
      onArchived();
    },
    onError: (error) => {
      toast.error('Could not archive the template', {
        description: error instanceof ApiError ? error.problem.detail : 'Unexpected error.',
      });
    },
  });

  const insertVariable = (name: string): void => {
    const element = bodyRef.current;
    const token = `{{${name}}}`;
    const start = element?.selectionStart ?? body.length;
    const end = element?.selectionEnd ?? start;
    const next = `${body.slice(0, start)}${token}${body.slice(end)}`;
    form.setValue('body', next, { shouldValidate: true, shouldDirty: true });
    requestAnimationFrame(() => {
      element?.focus();
      element?.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const bodyField = form.register('body');
  const ChannelIcon =
    channel === 'email' ? Mail : channel === 'whatsapp' ? MessageCircle : MessageSquare;

  return (
    <>
      <div className="glass-panel flex h-full flex-col rounded-xl">
        <header className="flex items-start justify-between gap-3 border-b border-white/8 px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-md border border-white/10 bg-white/[0.04] text-primary-soft">
                <ChannelIcon className="size-4" />
              </span>
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold text-white">
                  {template === null ? 'New template' : template.name}
                </h3>
                <p className="text-[10px] text-slate-500">
                  {template === null
                    ? 'Create a reusable message with validated variables'
                    : `${template.code} · v${template.version} · ${channel}`}
                </p>
              </div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {template === null ? null : (
              <Badge variant={TEMPLATE_STATUS_BADGE[template.status] ?? 'muted'}>{template.status}</Badge>
            )}
            {template !== null && canManage && template.status !== 'archived' ? (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Archive template"
                onClick={() => setArchiveOpen(true)}
              >
                <Archive className="size-3.5" />
              </Button>
            ) : null}
            <Button
              size="sm"
              onClick={form.handleSubmit((values) => saveMutation.mutate(values))}
              disabled={readOnly || saveMutation.isPending}
            >
              {saveMutation.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              {template === null ? 'Create' : 'Save'}
            </Button>
          </div>
        </header>

        <div className="grid min-h-0 flex-1 gap-0 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
          <form className="space-y-4 border-white/8 p-5 lg:border-r" onSubmit={(event) => event.preventDefault()}>
            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Name"
                htmlFor="template-name"
                required
                error={form.formState.errors.name?.message}
              >
                <Input id="template-name" placeholder="Hot lead — instant SMS" {...form.register('name')} />
              </Field>
              <Field
                label="Code"
                htmlFor="template-code"
                required
                hint={template === null ? 'immutable' : undefined}
                error={form.formState.errors.code?.message}
              >
                <Input
                  id="template-code"
                  placeholder="hot_lead_sms"
                  disabled={template !== null}
                  className="font-mono text-[11px]"
                  {...form.register('code')}
                />
              </Field>
            </div>

            <Field label="Channel" required>
              <div className="grid grid-cols-3 gap-1.5">
                {(Object.keys(CHANNEL_META) as Channel[]).map((value) => {
                  const meta = CHANNEL_META[value];
                  const Icon = meta.icon;
                  return (
                    <button
                      key={value}
                      type="button"
                      disabled={readOnly}
                      onClick={() => form.setValue('channel', value, { shouldValidate: true, shouldDirty: true })}
                      aria-pressed={channel === value}
                      className={cn(
                        'flex items-center justify-center gap-1.5 rounded-md border px-2 py-2 text-[11px] transition-colors disabled:opacity-50',
                        channel === value
                          ? 'border-primary/40 bg-primary/12 text-white'
                          : 'border-white/8 bg-white/[0.02] text-slate-400 hover:border-white/16',
                      )}
                    >
                      <Icon className="size-3.5" />
                      {meta.label}
                    </button>
                  );
                })}
              </div>
            </Field>

            {channel === 'email' ? (
              <Field
                label="Subject"
                htmlFor="template-subject"
                required
                error={form.formState.errors.subject?.message}
              >
                <Input
                  id="template-subject"
                  placeholder="Your {{propertyType}} loft enquiry"
                  {...form.register('subject')}
                />
              </Field>
            ) : null}

            {channel === 'whatsapp' ? (
              <Field
                label="Provider template"
                htmlFor="template-provider"
                required
                hint="approved name"
                error={form.formState.errors.providerTemplateName?.message}
              >
                <Input
                  id="template-provider"
                  placeholder="hot_lead_follow_up"
                  className="font-mono text-[11px]"
                  {...form.register('providerTemplateName')}
                />
              </Field>
            ) : null}

            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Language"
                htmlFor="template-language"
                error={form.formState.errors.language?.message}
              >
                <Input id="template-language" placeholder="en" {...form.register('language')} />
              </Field>
              <Field label="Status" htmlFor="template-status">
                <Select
                  value={form.watch('status') ?? 'draft'}
                  onValueChange={(value) =>
                    form.setValue('status', value as 'draft' | 'active', { shouldDirty: true })
                  }
                  disabled={readOnly}
                >
                  <SelectTrigger id="template-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <Field
              label="Body"
              htmlFor="template-body"
              required
              error={form.formState.errors.body?.message}
              hint={`${body.length}/${bodyLimit}`}
            >
              <Textarea
                id="template-body"
                rows={9}
                placeholder={'Hi {{firstName}}, thanks for your enquiry about your {{propertyType}}…'}
                aria-invalid={form.formState.errors.body !== undefined}
                disabled={readOnly}
                className="font-mono text-[11px] leading-relaxed"
                {...bodyField}
                ref={(node) => {
                  bodyField.ref(node);
                  bodyRef.current = node;
                }}
              />
            </Field>

            <div>
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                Insert variable
              </p>
              <div className="flex flex-wrap gap-1">
                {ALLOWED_VARIABLES.map((name) => (
                  <button
                    key={name}
                    type="button"
                    disabled={readOnly}
                    title={VARIABLE_HINTS[name]}
                    onClick={() => insertVariable(name)}
                    className={cn(
                      'rounded-full border px-2 py-0.5 font-mono text-[9px] transition-colors disabled:opacity-50',
                      (['score', 'qualification', 'timeline', 'budgetBand'] as readonly string[]).includes(name)
                        ? 'border-amber-400/25 bg-amber-400/8 text-amber-200/80 hover:border-amber-400/50'
                        : 'border-white/8 bg-white/[0.03] text-slate-400 hover:border-primary/35 hover:text-primary-soft',
                    )}
                  >
                    {`{{${name}}}`}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[9px] leading-relaxed text-slate-600">
                Amber variables are populated only by automated cadence sends. The gateway rejects
                unknown names, so only this vocabulary is offered.
              </p>
            </div>

            {sequenceOnly.length > 0 ? (
              <div className="flex items-start gap-1.5 rounded-md border border-amber-400/20 bg-amber-400/8 px-2.5 py-2 text-[10px] leading-relaxed text-amber-200">
                <TriangleAlert className="mt-px size-3 shrink-0" />
                {sequenceOnly.length} variable{sequenceOnly.length === 1 ? '' : 's'} can only be used
                by cadence steps, not manual follow-ups.
              </div>
            ) : null}

            <FormError message={form.formState.errors.root?.message} />
          </form>

          <aside className="bg-black/15 p-5">
            <div className="sticky top-0 space-y-3">
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                  <FileText className="size-3" />
                  Live preview
                </p>
                <Badge variant="outline" className="text-[9px]">
                  sample data
                </Badge>
              </div>

              {channel === 'email' ? (
                <div className="overflow-hidden rounded-lg border border-white/10 bg-[#0d1018]">
                  <div className="space-y-1 border-b border-white/8 bg-white/[0.03] px-3 py-2.5">
                    <p className="text-[9px] uppercase tracking-[0.08em] text-slate-600">Subject</p>
                    <p className="text-[12px] font-medium text-slate-200">
                      {subject.length === 0 ? (
                        <span className="text-slate-600">(no subject)</span>
                      ) : (
                        applySampleValues(subject)
                      )}
                    </p>
                  </div>
                  <div className="px-3 py-3">
                    <MarkdownPreview text={body} />
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-white/10 bg-[#0b141a] p-3">
                  <div className="ml-auto max-w-[92%] rounded-lg rounded-tr-sm bg-[#005c4b]/70 px-3 py-2">
                    <MarkdownPreview text={body} />
                    <p className="mt-1 text-right text-[8px] text-emerald-200/60">now ✓✓</p>
                  </div>
                </div>
              )}

              <div className="rounded-lg border border-white/8 bg-white/[0.02] p-3">
                <p className="mb-1.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                  Detected variables
                </p>
                {inspectPlaceholders(`${subject}\n${body}`).length === 0 &&
                (body.match(/\{\{/g) ?? []).length === 0 ? (
                  <p className="text-[10px] text-slate-600">None — this message sends verbatim.</p>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {Array.from(new Set(Array.from(`${subject}\n${body}`.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g)).map((match) => match[1]))).map(
                      (name) => (
                        <span
                          key={name}
                          className="rounded-full border border-white/8 bg-white/5 px-1.5 py-0.5 font-mono text-[8px] text-slate-300"
                        >
                          {`{{${name}}}`}
                        </span>
                      ),
                    )}
                  </div>
                )}
                <p className="mt-2 text-[9px] leading-relaxed text-slate-600">
                  Channel limit {bodyLimit.toLocaleString('en-GB')} characters. Opt-out wording is
                  appended by the gateway when missing.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>

      <Dialog open={archiveOpen} onOpenChange={setArchiveOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Archive this template?</DialogTitle>
            <DialogDescription>
              Archiving is reversible in the database but removes the template from manual and
              cadence selection. In-flight messages keep their rendered copy.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setArchiveOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => archiveMutation.mutate()}
              disabled={archiveMutation.isPending}
            >
              {archiveMutation.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Archive className="size-3.5" />}
              Archive
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
