'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, Loader2, TriangleAlert } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { toast } from 'sonner';
import { queryKeys } from '@/hooks/queries';
import { api, ApiError } from '@/lib/api/browser';
import type { Campaign } from '@/lib/api/types';
import { formatCurrency } from '@/lib/format';
import { useSession } from '@/providers/session-provider';
import { cn } from '@/lib/utils';

const MIN_BUDGET_CENTS = 500;
const STEP_CENTS = 500;

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

/**
 * A budget slider that commits on release rather than on every pixel of drag.
 * The gateway round-trip is the source of truth, so the value only settles once
 * Meta has accepted it; a failed write reverts to the last known budget instead
 * of leaving the contractor looking at a number that was never applied.
 */
export function BudgetSlider({
  campaign,
  currency,
  canManage,
  compact = false,
  className,
}: {
  readonly campaign: Campaign;
  readonly currency: string;
  readonly canManage: boolean;
  readonly compact?: boolean;
  readonly className?: string;
}) {
  const { user } = useSession();
  const queryClient = useQueryClient();
  const persisted = campaign.dailyBudgetCents ?? MIN_BUDGET_CENTS;
  const [value, setValue] = useState(persisted);
  const [state, setState] = useState<SaveState>('idle');
  const inFlight = useRef<number | null>(null);
  const savedTimer = useRef<number | null>(null);
  const canAdjust = canManage && campaign.status === 'active';

  const maxCents = useMemo(
    () => Math.max(20_000, Math.ceil((persisted * 2.2) / 1_000) * 1_000),
    [persisted],
  );

  useEffect(() => {
    if (inFlight.current === null) {
      setValue(persisted);
    }
  }, [persisted]);

  useEffect(
    () => () => {
      if (savedTimer.current !== null) {
        window.clearTimeout(savedTimer.current);
      }
    },
    [],
  );

  const mutation = useMutation({
    mutationFn: async (next: number) =>
      api.discovery.updateCampaignBudget(user.tenantId, campaign.externalCampaignId, next),
    onSuccess: (updated) => {
      inFlight.current = null;
      queryClient.setQueryData<readonly Campaign[]>(
        queryKeys.campaigns(user.tenantId),
        (current) =>
          current?.map((entry) => (entry.id === updated.id ? { ...entry, ...updated } : entry)) ??
          current,
      );
      setValue(updated.dailyBudgetCents ?? persisted);
      setState('saved');
      if (savedTimer.current !== null) {
        window.clearTimeout(savedTimer.current);
      }
      savedTimer.current = window.setTimeout(() => setState('idle'), 1_800);
    },
    onError: (error) => {
      inFlight.current = null;
      setState('error');
      setValue(persisted);
      toast.error('Budget not changed', {
        description:
          error instanceof ApiError
            ? error.problem.detail
            : 'The gateway did not accept the new daily budget.',
      });
    },
  });

  const commit = (next: number): void => {
    if (!canAdjust || next === persisted || inFlight.current === next) {
      return;
    }
    inFlight.current = next;
    setState('saving');
    mutation.mutate(next);
  };

  const fill = ((value - MIN_BUDGET_CENTS) / (maxCents - MIN_BUDGET_CENTS)) * 100;
  const cpl = campaign.leads === 0 ? null : campaign.spendCents / campaign.leads;

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium text-slate-200">{campaign.name}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[9px] text-slate-600">
            <span
              className={cn(
                'size-1 rounded-full',
                campaign.status === 'active' ? 'bg-emerald-400' : 'bg-slate-500',
              )}
            />
            {campaign.status === 'active' ? 'Active' : campaign.status}
            {cpl === null ? null : (
              <>
                <span className="text-slate-700">·</span>
                <span className={cpl > 15_000 ? 'text-amber-400/90' : 'text-emerald-400/90'}>
                  CPL {formatCurrency(cpl, currency)}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="shrink-0 text-right">
          <p className="font-mono text-[13px] font-semibold leading-none tabular-nums text-white">
            {formatCurrency(value, currency)}
            <span className="ml-0.5 text-[9px] font-normal text-slate-500">/day</span>
          </p>
          <p className="mt-1 flex h-3 items-center justify-end gap-1 text-[9px] leading-none">
            {state === 'saving' ? (
              <>
                <Loader2 className="size-2.5 animate-spin text-primary-soft" />
                <span className="text-slate-500">Saving</span>
              </>
            ) : state === 'saved' ? (
              <>
                <Check className="size-2.5 text-emerald-400" />
                <span className="text-emerald-400/90">Live</span>
              </>
            ) : state === 'error' ? (
              <>
                <TriangleAlert className="size-2.5 text-rose-400" />
                <span className="text-rose-300">Not saved</span>
              </>
            ) : (
              <span className="text-slate-600">
                {canAdjust ? 'Drag to adjust' : 'Read only'}
              </span>
            )}
          </p>
        </div>
      </div>

      <input
        type="range"
        min={MIN_BUDGET_CENTS}
        max={maxCents}
        step={STEP_CENTS}
        value={value}
        disabled={!canAdjust}
        aria-label={`Daily budget for ${campaign.name}`}
        aria-valuetext={`${formatCurrency(value, currency)} per day`}
        onChange={(event) => {
          setValue(Number(event.target.value));
          if (state !== 'idle') {
            setState('idle');
          }
        }}
        onPointerUp={() => commit(value)}
        onKeyUp={(event) => {
          if (event.key.startsWith('Arrow') || event.key === 'Home' || event.key === 'End') {
            commit(value);
          }
        }}
        onBlur={() => commit(value)}
        className="budget-slider w-full disabled:cursor-not-allowed disabled:opacity-50"
        style={
          {
            '--budget-fill': `${Math.min(100, Math.max(0, fill))}%`,
            '--budget-accent': '#4F75FF',
          } as CSSProperties
        }
      />

      {compact ? null : (
        <div className="flex items-center justify-between text-[8px] tabular-nums text-slate-600">
          <span>{formatCurrency(MIN_BUDGET_CENTS, currency)}</span>
          <span>
            {campaign.leads} lead{campaign.leads === 1 ? '' : 's'} · {campaign.clicks} clicks
          </span>
          <span>{formatCurrency(maxCents, currency)}</span>
        </div>
      )}
    </div>
  );
}
