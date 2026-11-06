'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, Send } from 'lucide-react';
import { useState } from 'react';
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
import { Field } from '@/components/ui/field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { queryKeys, useTemplatesQuery } from '@/hooks/queries';
import { api, ApiError } from '@/lib/api/browser';
import type { Channel, Lead } from '@/lib/api/types';
import { CHANNEL_META, leadDisplayName } from '@/lib/presentation';
import { bulkOutreachSchema, type BulkOutreachValues } from '@/lib/validation/schemas';
import { useSession } from '@/providers/session-provider';

export function BulkOutreachDialog({
  open,
  onOpenChange,
  leads,
  onCompleted,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly leads: readonly Lead[];
  readonly onCompleted: () => void;
}) {
  const { user } = useSession();
  const queryClient = useQueryClient();
  const templatesQuery = useTemplatesQuery();
  const [progress, setProgress] = useState<{ done: number; total: number }>({ done: 0, total: 0 });

  const form = useForm<BulkOutreachValues>({
    resolver: zodResolver(bulkOutreachSchema),
    defaultValues: { channel: 'email', templateId: '' },
  });

  const channel = form.watch('channel');
  const templates = (templatesQuery.data ?? []).filter(
    (template) => template.channel === channel && template.status === 'active',
  );

  const mutation = useMutation({
    mutationFn: async (values: BulkOutreachValues) => {
      let sent = 0;
      let failed = 0;
      let firstFailure: string | null = null;

      for (const [index, lead] of leads.entries()) {
        setProgress({ done: index, total: leads.length });
        try {
          await api.outreach.triggerFollowUp(
            user.tenantId,
            lead.id,
            { templateId: values.templateId },
            `bulk:${globalThis.crypto.randomUUID()}`,
          );
          sent += 1;
        } catch (error) {
          failed += 1;
          if (firstFailure === null) {
            firstFailure =
              error instanceof ApiError
                ? `${leadDisplayName(lead)}: ${error.problem.detail}`
                : `${leadDisplayName(lead)}: unexpected error`;
          }
        }
      }

      setProgress({ done: leads.length, total: leads.length });
      return { sent, failed, firstFailure };
    },
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.messages(user.tenantId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.leads(user.tenantId) });
      if (result.failed === 0) {
        toast.success(`${result.sent} follow-ups queued`, {
          description: 'Each message enters the next compliant sending window.',
        });
      } else {
        toast.warning(`${result.sent} queued · ${result.failed} failed`, {
          description: result.firstFailure ?? 'Some messages could not be queued.',
        });
      }
      form.reset({ channel, templateId: '' });
      onCompleted();
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error('Bulk send failed', {
        description: error instanceof ApiError ? error.problem.detail : 'Unexpected error.',
      });
    },
  });

  const busy = mutation.isPending;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) {
          onOpenChange(next);
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Send a follow-up to {leads.length} {leads.length === 1 ? 'lead' : 'leads'}
          </DialogTitle>
          <DialogDescription>
            One template is queued per lead. Values such as {'{{firstName}}'} are filled from each
            lead&apos;s own record by the gateway.
          </DialogDescription>
        </DialogHeader>

        <form
          className="space-y-4"
          onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
          noValidate
        >
          <Field label="Channel">
            <div className="grid grid-cols-3 gap-1.5">
              {(Object.keys(CHANNEL_META) as Channel[]).map((value) => {
                const meta = CHANNEL_META[value];
                const Icon = meta.icon;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      form.setValue('channel', value);
                      form.setValue('templateId', '');
                    }}
                    className={
                      channel === value
                        ? 'flex flex-col items-center gap-1 rounded-md border border-primary/40 bg-primary/12 px-2 py-2 text-[11px] text-white'
                        : 'flex flex-col items-center gap-1 rounded-md border border-white/8 bg-white/[0.02] px-2 py-2 text-[11px] text-slate-400 hover:border-white/16'
                    }
                    aria-pressed={channel === value}
                  >
                    <Icon className="size-3.5" />
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </Field>

          <Field
            label="Template"
            error={form.formState.errors.templateId?.message}
            hint={`${templates.length} active`}
          >
            <Select
              value={form.watch('templateId')}
              onValueChange={(value) => form.setValue('templateId', value, { shouldValidate: true })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Choose an active template" />
              </SelectTrigger>
              <SelectContent>
                {templates.length === 0 ? (
                  <SelectItem value="none" disabled>
                    No active {CHANNEL_META[channel].label} templates
                  </SelectItem>
                ) : (
                  templates.map((template) => (
                    <SelectItem key={template.id} value={template.id}>
                      {template.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </Field>

          <div className="max-h-28 space-y-1 overflow-y-auto rounded-md border border-white/8 bg-black/20 p-2">
            {leads.slice(0, 8).map((lead) => (
              <div key={lead.id} className="flex items-center justify-between gap-2 text-[10px]">
                <span className="truncate text-slate-300">{leadDisplayName(lead)}</span>
                <span className="shrink-0 text-slate-600">
                  {lead.email ?? lead.phone ?? 'no channel'}
                </span>
              </div>
            ))}
            {leads.length > 8 ? (
              <p className="pt-1 text-[9px] text-slate-600">+ {leads.length - 8} more</p>
            ) : null}
          </div>

          {busy ? (
            <div className="space-y-1">
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Sending…</span>
                <span className="tabular-nums">
                  {progress.done}/{progress.total}
                </span>
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-white/6">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${progress.total === 0 ? 0 : (progress.done / progress.total) * 100}%` }}
                />
              </div>
            </div>
          ) : null}

          <DialogFooter>
            <Badge variant="muted" className="mr-auto">
              {leads.length} {leads.length === 1 ? 'recipient' : 'recipients'}
            </Badge>
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={busy || templates.length === 0}>
              {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
              {busy ? 'Queueing…' : `Queue ${leads.length}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
