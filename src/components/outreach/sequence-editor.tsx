'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus, Timer, Trash2, Workflow } from 'lucide-react';
import { useFieldArray, useForm } from 'react-hook-form';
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
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { api, ApiError } from '@/lib/api/browser';
import type { Channel, MessageTemplate, Sequence } from '@/lib/api/types';
import { queryKeys } from '@/hooks/queries';
import { CHANNEL_META } from '@/lib/presentation';
import { formatDelay } from '@/lib/format';
import { sequenceSchema, type SequenceValues } from '@/lib/validation/schemas';
import { useSession } from '@/providers/session-provider';

function minutesToTime(minutes: number): string {
  const hours = Math.floor(minutes / 60) % 24;
  const mins = minutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

function timeToMinutes(value: string): number {
  const [hours, minutes] = value.split(':').map(Number);
  return (hours ?? 0) * 60 + (minutes ?? 0);
}

const DEFAULTS: SequenceValues = {
  code: '',
  name: '',
  steps: [{ channel: 'sms', templateId: '', delayMinutes: 0 }],
  dailyLimit: 50,
  startMinute: 480,
  endMinute: 1_200,
  timeZone: 'Europe/London',
  status: 'draft',
};

export function SequenceEditorDialog({
  open,
  onOpenChange,
  templates,
  onCreated,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly templates: readonly MessageTemplate[];
  readonly onCreated: (sequence: Sequence) => void;
}) {
  const { user, can } = useSession();
  const queryClient = useQueryClient();
  const canManage = can('outreach:manage');

  const form = useForm<SequenceValues>({
    resolver: zodResolver(sequenceSchema),
    defaultValues: DEFAULTS,
  });

  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'steps' });

  const mutation = useMutation({
    mutationFn: async (values: SequenceValues) => {
      return api.outreach.createSequence(user.tenantId, {
        code: values.code,
        name: values.name,
        steps: values.steps.map((step) => ({
          channel: step.channel,
          templateId: step.templateId,
          delayMinutes: Number(step.delayMinutes),
        })),
        dailyLimit: Number(values.dailyLimit ?? 50),
        sendingWindow: {
          startMinute: Number(values.startMinute),
          endMinute: Number(values.endMinute),
          timeZone: values.timeZone,
        },
        trigger: {
          minWarmth: values.minWarmth ?? null,
          minQualification: values.minQualification ?? null,
        },
        status: values.status ?? 'draft',
      });
    },
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.sequences(user.tenantId) });
      toast.success('Cadence created', {
        description: `${result.sequence.name} · ${result.sequence.steps.length} steps · ${result.sequence.status}`,
      });
      form.reset(DEFAULTS);
      onCreated(result.sequence);
      onOpenChange(false);
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        for (const [path, message] of Object.entries(error.fieldErrors())) {
          form.setError(path as keyof SequenceValues, { type: 'server', message });
        }
        toast.error('Could not create the cadence', { description: error.problem.detail });
        return;
      }
      toast.error('Could not create the cadence');
    },
  });

  const steps = form.watch('steps');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Workflow className="size-4 text-primary-soft" />
            New outreach cadence
          </DialogTitle>
          <DialogDescription>
            A cadence is an ordered set of messages. Each step references an active template and
            waits a delay after the previous step.
          </DialogDescription>
        </DialogHeader>

        <form
          className="space-y-4"
          onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
          noValidate
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label="Name" htmlFor="sequence-name" required error={form.formState.errors.name?.message}>
              <Input id="sequence-name" placeholder="Hot lead — 3 touch" {...form.register('name')} />
            </Field>
            <Field
              label="Code"
              htmlFor="sequence-code"
              required
              error={form.formState.errors.code?.message}
            >
              <Input
                id="sequence-code"
                placeholder="hot_lead_3_touch"
                className="font-mono text-[11px]"
                {...form.register('code')}
              />
            </Field>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                Steps
              </p>
              <span className="text-[10px] text-slate-600">{fields.length}/10</span>
            </div>

            <div className="space-y-2">
              {fields.map((field, index) => {
                const channel = steps[index]?.channel ?? 'sms';
                const channelTemplates = templates.filter(
                  (template) => template.channel === channel && template.status !== 'archived',
                );
                const ChannelIcon = CHANNEL_META[channel].icon;

                return (
                  <div
                    key={field.id}
                    className="relative rounded-lg border border-white/8 bg-white/[0.02] p-2.5"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-[10px] text-slate-400">
                        <span className="grid size-5 place-items-center rounded-full border border-primary/25 bg-primary/10 text-[9px] font-semibold text-primary-soft">
                          {index + 1}
                        </span>
                        {index === 0 ? 'Sends immediately on capture' : formatDelay(Number(steps[index]?.delayMinutes ?? 0))}
                      </span>
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        disabled={fields.length === 1}
                        aria-label={`Remove step ${index + 1}`}
                        className="rounded p-1 text-slate-600 transition-colors hover:bg-white/6 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-[1fr_1.4fr_0.7fr] gap-2">
                      <Select
                        value={channel}
                        onValueChange={(value) => {
                          const next = value as Channel;
                          form.setValue(`steps.${index}.channel`, next, { shouldValidate: true });
                          const currentTemplate = steps[index]?.templateId;
                          const match = templates.find(
                            (template) => template.id === currentTemplate && template.channel === next,
                          );
                          if (match === undefined) {
                            form.setValue(`steps.${index}.templateId`, '');
                          }
                        }}
                      >
                        <SelectTrigger className="h-8 text-[11px]">
                          <span className="flex items-center gap-1.5">
                            <ChannelIcon className="size-3" />
                            <SelectValue />
                          </span>
                        </SelectTrigger>
                        <SelectContent>
                          {(Object.keys(CHANNEL_META) as Channel[]).map((value) => (
                            <SelectItem key={value} value={value}>
                              {CHANNEL_META[value].label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <Select
                        value={steps[index]?.templateId ?? ''}
                        onValueChange={(value) =>
                          form.setValue(`steps.${index}.templateId`, value, { shouldValidate: true })
                        }
                      >
                        <SelectTrigger className="h-8 text-[11px]">
                          <SelectValue placeholder="Choose template" />
                        </SelectTrigger>
                        <SelectContent>
                          {channelTemplates.length === 0 ? (
                            <SelectItem value="none" disabled>
                              No templates for {CHANNEL_META[channel].label}
                            </SelectItem>
                          ) : (
                            channelTemplates.map((template) => (
                              <SelectItem key={template.id} value={template.id}>
                                {template.name}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>

                      <div className="relative">
                        <Input
                          type="number"
                          min={0}
                          max={10_080}
                          step={1}
                          aria-label={`Delay for step ${index + 1} in minutes`}
                          className="h-8 pr-7 text-[11px]"
                          {...form.register(`steps.${index}.delayMinutes`, { valueAsNumber: true })}
                        />
                        <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-slate-600">
                          min
                        </span>
                      </div>
                    </div>

                    {form.formState.errors.steps?.[index]?.templateId?.message === undefined ? null : (
                      <p className="mt-1.5 text-[10px] text-rose-400">
                        {form.formState.errors.steps[index]?.templateId?.message}
                      </p>
                    )}
                    {form.formState.errors.steps?.[index]?.delayMinutes?.message === undefined ? null : (
                      <p className="mt-1.5 text-[10px] text-rose-400">
                        {form.formState.errors.steps[index]?.delayMinutes?.message}
                      </p>
                    )}

                    {index === 0 ? (
                      <p className="mt-1.5 flex items-center gap-1 text-[9px] text-slate-600">
                        <Timer className="size-2.5" />
                        Step 1 delay is measured from enrolment; 0 sends instantly.
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                append({
                  channel: 'email',
                  templateId: '',
                  delayMinutes: 60,
                })
              }
              disabled={fields.length >= 10}
              className="w-full border-dashed"
            >
              <Plus className="size-3.5" />
              Add step
            </Button>

            {form.formState.errors.steps?.message === undefined ? null : (
              <p className="text-[11px] text-rose-400">{form.formState.errors.steps.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Minimum warmth" hint="optional">
              <Select
                value={form.watch('minWarmth') ?? 'any'}
                onValueChange={(value) =>
                  form.setValue('minWarmth', value === 'any' ? undefined : (value as 'hot' | 'warm' | 'cool' | 'cold'))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any warmth</SelectItem>
                  <SelectItem value="hot">Hot and above</SelectItem>
                  <SelectItem value="warm">Warm and above</SelectItem>
                  <SelectItem value="cool">Cool and above</SelectItem>
                  <SelectItem value="cold">Cold and above</SelectItem>
                </SelectContent>
              </Select>
            </Field>

            <Field label="Minimum qualification" hint="optional">
              <Select
                value={form.watch('minQualification') ?? 'any'}
                onValueChange={(value) =>
                  form.setValue(
                    'minQualification',
                    value === 'any' ? undefined : (value as 'qualified' | 'nurture' | 'disqualified'),
                  )
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any qualification</SelectItem>
                  <SelectItem value="qualified">Qualified only</SelectItem>
                  <SelectItem value="nurture">Nurture and above</SelectItem>
                  <SelectItem value="disqualified">Disqualified</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>

          <div className="space-y-2 rounded-lg border border-white/8 bg-white/[0.02] p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Sending window &amp; limits
            </p>
            <div className="grid grid-cols-3 gap-2">
              <Field label="From" htmlFor="window-start">
                <Input
                  id="window-start"
                  type="time"
                  value={minutesToTime(Number(form.watch('startMinute')))}
                  onChange={(event) =>
                    form.setValue('startMinute', timeToMinutes(event.target.value), {
                      shouldValidate: true,
                    })
                  }
                />
              </Field>
              <Field label="Until" htmlFor="window-end">
                <Input
                  id="window-end"
                  type="time"
                  value={minutesToTime(Number(form.watch('endMinute')))}
                  onChange={(event) =>
                    form.setValue('endMinute', timeToMinutes(event.target.value), {
                      shouldValidate: true,
                    })
                  }
                />
              </Field>
              <Field label="Daily limit" htmlFor="daily-limit">
                <Input
                  id="daily-limit"
                  type="number"
                  min={1}
                  max={500}
                  {...form.register('dailyLimit', { valueAsNumber: true })}
                />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Time zone" htmlFor="sequence-tz" hint="IANA">
                <Input id="sequence-tz" placeholder="Europe/London" {...form.register('timeZone')} />
              </Field>
              <Field label="Initial status" htmlFor="sequence-status">
                <Select
                  value={form.watch('status') ?? 'draft'}
                  onValueChange={(value) => form.setValue('status', value as 'draft' | 'active')}
                >
                  <SelectTrigger id="sequence-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <p className="text-[9px] leading-relaxed text-slate-600">
              SMS and WhatsApp respect quiet hours outside this window; email is never held back.
            </p>
          </div>

          <DialogFooter>
            <Badge variant="muted" className="mr-auto">
              {fields.length} step{fields.length === 1 ? '' : 's'}
            </Badge>
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={!canManage || mutation.isPending}>
              {mutation.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Workflow className="size-3.5" />}
              Create cadence
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
