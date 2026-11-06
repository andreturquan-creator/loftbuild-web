'use client';

import { ArrowUpRight, SquareKanban } from 'lucide-react';
import Link from 'next/link';
import type { StageSummary } from '@/lib/insights';
import { formatCompactCurrency, formatNumber } from '@/lib/format';
import { LEAD_STATUS_META } from '@/lib/presentation';
import { cn } from '@/lib/utils';

const ACTIVE_STAGES = new Set(['new', 'contact_attempted', 'qualified', 'converted']);

export function PipelineSnapshot({
  stages,
  currency,
  pipelineValueCents,
  wonValueCents,
  convertedCount,
  averageScore,
  totalLeads,
  className,
}: {
  readonly stages: readonly StageSummary[];
  readonly currency: string;
  readonly pipelineValueCents: number;
  readonly wonValueCents: number;
  readonly convertedCount: number;
  readonly averageScore: number | null;
  readonly totalLeads: number;
  readonly className?: string;
}) {
  const maxCount = Math.max(...stages.map((stage) => stage.count), 1);

  return (
    <section
      className={cn(
        'flex h-full flex-col overflow-hidden rounded-xl border border-white/8 bg-card/60 shadow-card',
        className,
      )}
      aria-label="Pipeline by stage"
    >
      <header className="flex items-start justify-between gap-3 border-b border-white/8 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid size-7 shrink-0 place-items-center rounded-md border border-primary/25 bg-primary/12 text-primary-soft">
            <SquareKanban className="size-3.5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[12px] font-semibold text-white">Lead pipeline</h3>
            <p className="truncate text-[9px] text-slate-600">
              {formatNumber(totalLeads)} enquiries · every stage in view
            </p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[9px] uppercase tracking-[0.1em] text-slate-600">Open value</p>
          <p className="stat-value text-[15px] font-semibold text-emerald-300">
            {formatCompactCurrency(pipelineValueCents, currency)}
          </p>
        </div>
      </header>

      <div className="flex-1 px-2 py-2">
        <ul>
          {stages.map((stage) => {
            const meta = LEAD_STATUS_META[stage.status];
            const active = ACTIVE_STAGES.has(stage.status);
            return (
              <li key={stage.status}>
                <Link
                  href="/dashboard/leads"
                  className="group flex items-center gap-2 rounded-md px-2 py-1.5 transition-colors hover:bg-white/[0.035]"
                >
                  <span
                    className="size-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: meta.hex, boxShadow: `0 0 8px ${meta.hex}55` }}
                    aria-hidden
                  />
                  <span className="w-[76px] shrink-0 truncate text-[11px] text-slate-300">
                    {meta.label}
                  </span>
                  <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-white/5">
                    <span
                      className="block h-full rounded-full transition-[width] duration-300"
                      style={{
                        width: `${Math.max((stage.count / maxCount) * 100, stage.count > 0 ? 4 : 0)}%`,
                        background: `linear-gradient(90deg, color-mix(in srgb, ${meta.hex} 55%, transparent), ${meta.hex})`,
                      }}
                    />
                  </span>
                  <span className="w-6 shrink-0 text-right text-[11px] font-medium tabular-nums text-white">
                    {stage.count}
                  </span>
                  <span
                    className={cn(
                      'w-14 shrink-0 text-right text-[10px] tabular-nums',
                      active ? 'text-slate-400' : 'text-slate-600',
                    )}
                  >
                    {active ? formatCompactCurrency(stage.valueCents, currency) : '—'}
                  </span>
                  <ArrowUpRight className="size-3 shrink-0 text-slate-600 opacity-0 transition-opacity group-hover:opacity-100" />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <footer className="flex items-center justify-between gap-2 border-t border-white/8 px-4 py-2.5 text-[9px]">
        <span className="flex items-center gap-1.5 text-slate-600">
          <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden />
          <span className="text-slate-400">Won</span>
          <span className="font-medium tabular-nums text-emerald-300">
            {formatCompactCurrency(wonValueCents, currency)}
          </span>
          <span className="text-slate-700">·</span>
          {formatNumber(convertedCount)} job{convertedCount === 1 ? '' : 's'}
        </span>
        <span className="text-slate-600">
          Avg score{' '}
          <span className="font-medium tabular-nums text-slate-300">
            {averageScore === null ? '—' : averageScore}
          </span>
        </span>
      </footer>
    </section>
  );
}
