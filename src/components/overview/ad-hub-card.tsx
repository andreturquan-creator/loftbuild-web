'use client';

import { ArrowUpRight, Lock } from 'lucide-react';
import Link from 'next/link';
import { FacebookIcon } from '@/components/brand/facebook-icon';
import { BudgetSlider } from '@/components/ui/budget-slider';
import type { Campaign } from '@/lib/api/types';
import type { CommandMetrics } from '@/lib/insights';
import { formatCurrency, formatCurrencyWhole } from '@/lib/format';
import { cn } from '@/lib/utils';

function Stat({
  label,
  value,
  tone,
}: {
  readonly label: string;
  readonly value: string;
  readonly tone?: string;
}) {
  return (
    <div className="px-3 py-2.5 first:pl-4 last:pr-4">
      <p className="text-[8px] font-semibold uppercase tracking-[0.1em] text-slate-600">{label}</p>
      <p className={cn('mt-1 text-[14px] font-semibold tabular-nums text-white', tone)}>{value}</p>
    </div>
  );
}

export function AdHubCard({
  campaigns,
  metrics,
  currency,
  canManage,
  className,
}: {
  readonly campaigns: readonly Campaign[];
  readonly metrics: CommandMetrics;
  readonly currency: string;
  readonly canManage: boolean;
  readonly className?: string;
}) {
  const active = campaigns
    .filter((campaign) => campaign.status === 'active' && campaign.dailyBudgetCents !== null)
    .sort((a, b) => b.spendCents - a.spendCents);
  const visible = active.slice(0, 3);

  return (
    <section
      className={cn(
        'flex h-full flex-col overflow-hidden rounded-xl border border-white/8 bg-card/60 shadow-card',
        className,
      )}
      aria-label="Ad hub budget controls"
    >
      <header className="flex items-center justify-between gap-3 border-b border-white/8 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid size-7 shrink-0 place-items-center rounded-md border border-primary/25 bg-primary/12 text-primary-soft">
            <FacebookIcon className="size-3.5" />
          </span>
          <div className="min-w-0">
            <h3 className="flex items-center gap-1.5 text-[12px] font-semibold text-white">
              Ad hub
              <span className="rounded-full border border-emerald-400/20 bg-emerald-400/8 px-1.5 py-px text-[8px] font-medium uppercase tracking-wide text-emerald-300">
                Meta
              </span>
            </h3>
            <p className="truncate text-[9px] text-slate-600">
              {active.length} active campaign{active.length === 1 ? '' : 's'} ·{' '}
              {formatCurrency(metrics.dailyBudgetCents, currency)}/day
            </p>
          </div>
        </div>
        <Link
          href="/dashboard/discovery"
          className="flex shrink-0 items-center gap-1 text-[10px] font-medium text-slate-500 transition-colors hover:text-primary-soft"
        >
          Manage
          <ArrowUpRight className="size-3" />
        </Link>
      </header>

      <div className="grid grid-cols-3 divide-x divide-white/6 border-b border-white/8">
        <Stat label="Spend tracked" value={formatCurrency(metrics.spendCents, currency)} />
        <Stat
          label="Blended CPL"
          value={metrics.cplCents === null ? '—' : formatCurrencyWhole(metrics.cplCents, currency)}
          tone={
            metrics.cplCents === null
              ? 'text-slate-500'
              : metrics.cplCents <= 50_000
                ? 'text-emerald-300'
                : 'text-amber-300'
          }
        />
        <Stat label="Form leads" value={String(metrics.campaignLeads)} />
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {visible.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-1 py-6 text-center">
            <p className="text-[11px] font-medium text-slate-300">No active campaign budgets</p>
            <p className="text-[9px] text-slate-600">
              Connect Meta and sync campaigns to control budgets from here.
            </p>
          </div>
        ) : (
          visible.map((campaign, index) => (
            <div
              key={campaign.id}
              className={cn(index > 0 && 'border-t border-white/6 pt-3')}
            >
              <BudgetSlider
                campaign={campaign}
                currency={currency}
                canManage={canManage}
                compact
              />
            </div>
          ))
        )}
      </div>

      <footer className="flex items-center justify-between gap-2 border-t border-white/8 px-4 py-2.5 text-[9px]">
        {canManage ? (
          <span className="flex items-center gap-1.5 text-slate-600">
            <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden />
            Changes publish to Meta on release
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-slate-600">
            <Lock className="size-2.5" />
            Read-only role
          </span>
        )}
        {active.length > visible.length ? (
          <Link
            href="/dashboard/discovery"
            className="shrink-0 font-medium text-slate-500 transition-colors hover:text-primary-soft"
          >
            +{active.length - visible.length} more
          </Link>
        ) : (
          <span className="shrink-0 text-slate-700">{campaigns.length} total</span>
        )}
      </footer>
    </section>
  );
}
