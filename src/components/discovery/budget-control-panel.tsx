'use client';

import { SlidersHorizontal } from 'lucide-react';
import { BudgetSlider } from '@/components/ui/budget-slider';
import type { Campaign } from '@/lib/api/types';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';

const SLIDER_COLORS = ['#4F75FF', '#38BDF8', '#10B981', '#F59E0B', '#8B5CF6'] as const;

export function BudgetControlPanel({
  campaigns,
  currency,
  canManage,
}: {
  readonly campaigns: readonly Campaign[];
  readonly currency: string;
  readonly canManage: boolean;
}) {
  const active = campaigns
    .filter((campaign) => campaign.status === 'active' && campaign.dailyBudgetCents !== null)
    .sort((a, b) => b.spendCents - a.spendCents);
  const dailyTotal = active.reduce((total, campaign) => total + (campaign.dailyBudgetCents ?? 0), 0);

  return (
    <section className="mb-5 overflow-hidden rounded-xl border border-white/8 bg-card/60">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-md border border-primary/25 bg-primary/12 text-primary-soft">
            <SlidersHorizontal className="size-3.5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[12px] font-semibold text-white">Budget control room</h3>
            <p className="truncate text-[9px] text-slate-600">
              Drag to reallocate spend — each release is validated against Meta before it persists
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-right">
          <div>
            <p className="text-[8px] uppercase tracking-[0.1em] text-slate-600">Daily commitment</p>
            <p className="stat-value text-[14px] font-semibold text-white">
              {formatCurrency(dailyTotal, currency)}
            </p>
          </div>
          <span className="h-7 w-px bg-white/8" aria-hidden />
          <div>
            <p className="text-[8px] uppercase tracking-[0.1em] text-slate-600">Active</p>
            <p className="text-[14px] font-semibold tabular-nums text-slate-300">{active.length}</p>
          </div>
        </div>
      </header>

      {active.length === 0 ? (
        <p className="px-4 py-8 text-center text-[11px] text-slate-500">
          No active campaigns with a daily budget. Sync a campaign from Meta to control its budget
          here.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 xl:grid-cols-[repeat(auto-fit,minmax(280px,1fr))]">
          {active.map((campaign, index) => (
            <div
              key={campaign.id}
              className={cn(
                'rounded-lg border border-white/6 bg-white/[0.015] p-3 transition-colors',
                canManage && campaign.status === 'active'
                  ? 'hover:border-white/12'
                  : 'opacity-80',
              )}
            >
              <BudgetSlider
                campaign={campaign}
                currency={currency}
                canManage={canManage}
                compact={false}
              />
              <span
                aria-hidden
                className="mt-2 block h-px w-full"
                style={{
                  background: `linear-gradient(90deg, ${SLIDER_COLORS[index % SLIDER_COLORS.length]}, transparent)`,
                  opacity: 0.25,
                }}
              />
            </div>
          ))}
        </div>
      )}

      <p className="border-t border-white/6 px-4 py-2 text-[9px] text-slate-600">
        Need an exact figure? Use the pencil in the campaign table below. Budgets are per day in{' '}
        {currency.toUpperCase()} and apply from the next Meta billing cycle.
      </p>
    </section>
  );
}
