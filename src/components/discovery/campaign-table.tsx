'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, Pencil, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { api, ApiError } from '@/lib/api/browser';
import type { Campaign } from '@/lib/api/types';
import { queryKeys } from '@/hooks/queries';
import {
  formatCompact,
  formatCurrency,
  formatCurrencyFromPence,
  formatDateTime,
  formatRelativeTime,
} from '@/lib/format';
import { CAMPAIGN_STATUS_BADGE } from '@/lib/presentation';
import { useSession } from '@/providers/session-provider';

const budgetFormSchema = z.object({
  pounds: z
    .number()
    .min(1, 'Minimum daily budget is £1.00.')
    .max(1_000_000, 'That budget exceeds the maximum.'),
});

type BudgetFormValues = z.infer<typeof budgetFormSchema>;

export function CampaignTable({
  campaigns,
  currency,
  canManage,
}: {
  readonly campaigns: readonly Campaign[];
  readonly currency: string;
  readonly canManage: boolean;
}) {
  const { user } = useSession();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Campaign | null>(null);

  const form = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetFormSchema),
    defaultValues: { pounds: 0 },
  });

  useEffect(() => {
    if (editing !== null) {
      form.reset({ pounds: Math.round((editing.dailyBudgetCents ?? 0) / 100) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing?.id]);

  const mutation = useMutation({
    mutationFn: async (values: BudgetFormValues) => {
      if (editing === null) {
        throw new Error('No campaign selected');
      }
      return api.discovery.updateCampaignBudget(
        user.tenantId,
        editing.externalCampaignId,
        Math.round(values.pounds * 100),
      );
    },
    onSuccess: (campaign) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.campaigns(user.tenantId) });
      toast.success('Daily budget updated', {
        description: `${campaign.name} · ${formatCurrency(campaign.dailyBudgetCents ?? 0, currency)}/day`,
      });
      setEditing(null);
    },
    onError: (error) => {
      toast.error('Could not update the budget', {
        description: error instanceof ApiError ? error.problem.detail : 'Unexpected error.',
      });
    },
  });

  if (campaigns.length === 0) {
    return (
      <div className="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-white/8 px-6 py-12 text-center">
        <TriangleAlert className="size-4 text-slate-600" />
        <p className="text-sm font-medium text-slate-300">No campaigns synced</p>
        <p className="text-xs text-slate-500">
          Connect an ad account, then run a sync to pull campaign delivery metrics.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-white/8 bg-card/50">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Campaign</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Daily budget</TableHead>
              <TableHead className="text-right">Spend</TableHead>
              <TableHead className="text-right">Impressions</TableHead>
              <TableHead className="text-right">Clicks</TableHead>
              <TableHead className="text-right">Leads</TableHead>
              <TableHead className="text-right">CPL</TableHead>
              <TableHead>Synced</TableHead>
              <TableHead className="w-9">
                <span className="sr-only">Edit</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {campaigns.map((campaign) => {
              const cpl = campaign.leads > 0 ? campaign.spendCents / campaign.leads : null;
              return (
                <TableRow key={campaign.id}>
                  <TableCell>
                    <p className="max-w-[220px] truncate text-[12px] font-medium text-slate-200">
                      {campaign.name}
                    </p>
                    <p className="max-w-[220px] truncate font-mono text-[9px] text-slate-600">
                      {campaign.objective ?? campaign.externalCampaignId}
                    </p>
                  </TableCell>
                  <TableCell>
                    <Badge variant={CAMPAIGN_STATUS_BADGE[campaign.status] ?? 'muted'}>
                      {campaign.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-[11px] text-slate-300">
                    {formatCurrencyFromPence(campaign.dailyBudgetCents, currency)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-[11px] text-slate-300">
                    {formatCurrency(campaign.spendCents, currency)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-[11px] text-slate-400">
                    {formatCompact(campaign.impressions)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-[11px] text-slate-400">
                    {formatCompact(campaign.clicks)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-[11px] font-medium text-white">
                    {campaign.leads}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-[11px]">
                    <span className={cpl === null ? 'text-slate-600' : cpl > 15_000 ? 'text-amber-300' : 'text-emerald-300'}>
                      {cpl === null ? '—' : formatCurrency(cpl, currency)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span
                      className="text-[10px] text-slate-500"
                      title={formatDateTime(campaign.syncedAt)}
                    >
                      {formatRelativeTime(campaign.syncedAt)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Edit budget for ${campaign.name}`}
                      disabled={!canManage}
                      onClick={() => setEditing(campaign)}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <Dialog open={editing !== null} onOpenChange={(open) => (open ? undefined : setEditing(null))}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Update daily budget</DialogTitle>
            <DialogDescription>
              {editing?.name}. The gateway validates the new budget against Meta before persisting it.
            </DialogDescription>
          </DialogHeader>

          <form
            className="space-y-4"
            onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
            noValidate
          >
            <Field
              label="Daily budget (£)"
              htmlFor="budget-pounds"
              required
              error={form.formState.errors.pounds?.message}
              hint="minimum £1.00"
            >
              <Input
                id="budget-pounds"
                type="number"
                min={1}
                step="0.01"
                {...form.register('pounds', { valueAsNumber: true })}
              />
            </Field>

            <div className="rounded-md border border-white/8 bg-black/20 px-3 py-2 text-[10px] text-slate-500">
              Current budget:{' '}
              <span className="text-slate-300">
                {formatCurrencyFromPence(editing?.dailyBudgetCents ?? null, currency)}
              </span>{' '}
              per day
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={mutation.isPending || !canManage}>
                {mutation.isPending ? <Loader2 className="size-3.5 animate-spin" /> : null}
                Save budget
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
