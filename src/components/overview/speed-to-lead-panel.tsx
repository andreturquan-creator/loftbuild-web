'use client';

import {
  ArrowUpRight,
  CheckCircle2,
  MessageSquare,
  Phone,
  Timer,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { WarmthBadge } from '@/components/ui/warmth-badge';
import type { LeadInsight } from '@/lib/insights';
import type { CommandMetrics } from '@/lib/insights';
import { formatCurrencyFromPence, formatNumber, formatResponseMinutes } from '@/lib/format';
import { leadDisplayName, leadInitials, WARMTH_META } from '@/lib/presentation';
import { cn } from '@/lib/utils';
import { SegmentBar } from './metric-card';

function responseTone(median: number | null): string {
  if (median === null) {
    return 'text-slate-400';
  }
  return median <= 5 ? 'text-emerald-300' : 'text-amber-300';
}

function slaTone(pct: number | null): string {
  if (pct === null) {
    return 'text-slate-400';
  }
  return pct >= 80 ? 'text-emerald-300' : pct > 0 ? 'text-amber-300' : 'text-rose-300';
}

function waitingTone(minutes: number): string {
  if (minutes > 60) {
    return 'text-rose-300';
  }
  return minutes > 15 ? 'text-amber-300' : 'text-slate-400';
}

function QueueRow({ entry, currency }: { readonly entry: LeadInsight; readonly currency: string }) {
  const { lead, evaluation } = entry;
  const meta = WARMTH_META[entry.warmth];
  const property =
    lead.propertyType === null ? 'Property unknown' : lead.propertyType.replace(/_/g, ' ');

  return (
    <li className="group flex items-center gap-2.5 rounded-lg px-1 py-1.5 transition-colors hover:bg-white/[0.03]">
      <span
        className="grid size-8 shrink-0 place-items-center rounded-full border text-[10px] font-semibold"
        style={{
          color: meta.hex,
          borderColor: `color-mix(in srgb, ${meta.hex} 32%, transparent)`,
          backgroundColor: `color-mix(in srgb, ${meta.hex} 12%, transparent)`,
        }}
      >
        {leadInitials(lead)}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-1.5">
          <p className="truncate text-[12px] font-medium text-white">{leadDisplayName(lead)}</p>
          <WarmthBadge warmth={entry.warmth} score={entry.score} size="xs" />
        </div>
        <p className="mt-0.5 truncate text-[9px] capitalize text-slate-500">
          {lead.postcode ?? 'No postcode'} · {property} ·{' '}
          <span className="tabular-nums">
            {formatCurrencyFromPence(evaluation?.budgetCents ?? null, currency)}
          </span>
        </p>
      </div>

      <div className="shrink-0 text-right">
        <p className={cn('text-[11px] font-medium tabular-nums', waitingTone(entry.waitingMinutes))}>
          {formatResponseMinutes(entry.waitingMinutes)}
        </p>
        <p className="text-[8px] uppercase tracking-[0.08em] text-slate-600">waiting</p>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {lead.phone === null ? null : (
          <>
            <a
              href={`tel:${lead.phone}`}
              aria-label={`Call ${leadDisplayName(lead)}`}
              title={`Call ${lead.phone}`}
              className="grid size-8 place-items-center rounded-md border border-emerald-400/22 bg-emerald-400/8 text-emerald-300/90 transition-colors hover:border-emerald-400/45 hover:bg-emerald-400/16 hover:text-emerald-200"
            >
              <Phone className="size-3.5" />
            </a>
            <a
              href={`sms:${lead.phone}`}
              aria-label={`Text ${leadDisplayName(lead)}`}
              title={`Text ${lead.phone}`}
              className="grid size-8 place-items-center rounded-md border border-white/8 bg-white/[0.03] text-slate-400 transition-colors hover:border-sky-400/35 hover:bg-sky-400/10 hover:text-sky-300"
            >
              <MessageSquare className="size-3.5" />
            </a>
          </>
        )}
      </div>
    </li>
  );
}

export function SpeedToLeadPanel({
  metrics,
  currency,
  className,
}: {
  readonly metrics: CommandMetrics;
  readonly currency: string;
  readonly className?: string;
}) {
  const queue = metrics.awaitingFirstTouch;
  const visible = queue.slice(0, 4);

  return (
    <section
      className={cn(
        'relative flex flex-col overflow-hidden rounded-xl border border-white/8 bg-card/60 shadow-card',
        className,
      )}
      aria-label="Speed to lead"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent"
      />

      <header className="flex items-center justify-between gap-3 border-b border-white/8 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid size-7 shrink-0 place-items-center rounded-md border border-emerald-400/22 bg-emerald-400/10 text-emerald-300">
            <Zap className="size-3.5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[12px] font-semibold text-white">Speed-to-lead</h3>
            <p className="truncate text-[9px] text-slate-600">
              First reply performance across every channel
            </p>
          </div>
        </div>
        <Link
          href="/dashboard/outreach"
          className="flex shrink-0 items-center gap-1 text-[10px] font-medium text-slate-500 transition-colors hover:text-primary-soft"
        >
          Cadences
          <ArrowUpRight className="size-3" />
        </Link>
      </header>

      <div className="grid grid-cols-2 gap-3 px-4 pb-3 pt-4">
        <div>
          <p className="flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-600">
            <Timer className="size-2.5" />
            Median first reply
          </p>
          <p
            className={cn(
              'stat-value mt-1.5 text-[30px] font-semibold leading-none',
              responseTone(metrics.medianResponseMinutes),
            )}
          >
            {metrics.medianResponseMinutes === null
              ? '—'
              : formatResponseMinutes(metrics.medianResponseMinutes)}
          </p>
          <p className="mt-1.5 text-[9px] text-slate-600">
            Target under <span className="text-slate-400">5 min</span>
          </p>
        </div>

        <div className="border-l border-white/6 pl-4">
          <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-600">
            Inside 5 min
          </p>
          <p
            className={cn(
              'stat-value mt-1.5 text-[30px] font-semibold leading-none',
              slaTone(metrics.slaCompliancePct),
            )}
          >
            {metrics.slaCompliancePct === null ? '—' : `${metrics.slaCompliancePct}%`}
          </p>
          <p className="mt-1.5 text-[9px] text-slate-600">
            {formatNumber(metrics.respondedCount)} first replies tracked
          </p>
        </div>
      </div>

      <div className="px-4">
        <SegmentBar
          height={8}
          segments={metrics.responseBuckets.map((bucket) => ({
            key: bucket.key,
            label: bucket.label,
            value: bucket.count,
            hex: bucket.hex,
          }))}
        />
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1">
          {metrics.responseBuckets.map((bucket) => (
            <div key={bucket.key} className="flex items-center gap-1.5 text-[9px]">
              <span
                className="size-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: bucket.hex }}
                aria-hidden
              />
              <dt className="truncate text-slate-500">{bucket.label}</dt>
              <dd className="ml-auto tabular-nums text-slate-300">{bucket.count}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-3 flex min-h-0 flex-1 flex-col border-t border-white/8 px-4 pb-3 pt-3">
        <div className="flex items-center justify-between">
          <h4 className="text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-500">
            Needs a first reply
          </h4>
          <span
            className={cn(
              'rounded-full border px-2 py-0.5 text-[9px] font-medium tabular-nums',
              queue.length === 0
                ? 'border-emerald-400/20 bg-emerald-400/8 text-emerald-300'
                : 'border-amber-400/20 bg-amber-400/8 text-amber-200',
            )}
          >
            {queue.length === 0 ? 'All answered' : `${queue.length} waiting`}
          </span>
        </div>

        {visible.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-1.5 py-6 text-center">
            <span className="grid size-9 place-items-center rounded-full border border-emerald-400/25 bg-emerald-400/10 text-emerald-300">
              <CheckCircle2 className="size-4" />
            </span>
            <p className="text-[11px] font-medium text-slate-300">Every enquiry has a first reply</p>
            <p className="max-w-[260px] text-[9px] leading-relaxed text-slate-600">
              New webhook leads appear here within seconds and start their cadence automatically.
            </p>
          </div>
        ) : (
          <ul className="mt-1.5 min-h-0 flex-1 divide-y divide-white/4 overflow-y-auto">
            {visible.map((entry) => (
              <QueueRow key={entry.lead.id} entry={entry} currency={currency} />
            ))}
          </ul>
        )}

        {queue.length > visible.length ? (
          <Link
            href="/dashboard/leads"
            className="mt-1 flex items-center justify-center gap-1 rounded-md border border-white/6 py-1.5 text-[9px] text-slate-500 transition-colors hover:border-white/12 hover:text-slate-300"
          >
            +{queue.length - visible.length} more untouched enquir
            {queue.length - visible.length === 1 ? 'y' : 'ies'} in the pipeline
            <ArrowUpRight className="size-2.5" />
          </Link>
        ) : null}
      </div>
    </section>
  );
}
