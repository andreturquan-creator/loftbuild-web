'use client';

import { ArrowRight, Clock3, Flame, RefreshCw, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function CommandHeader({
  greeting,
  firstName,
  dateLabel,
  hotLeads,
  awaiting,
  failed,
  refreshing,
  onRefresh,
}: {
  readonly greeting: string;
  readonly firstName: string;
  readonly dateLabel: string;
  readonly hotLeads: number;
  readonly awaiting: number;
  readonly failed: number;
  readonly refreshing: boolean;
  readonly onRefresh: () => void;
}) {
  return (
    <header className="mb-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-primary-soft">
              Command center
            </p>
            <span className="flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/8 px-2 py-0.5 text-[9px] font-medium text-emerald-300">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-1.5 animate-pulse-dot rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex size-1.5 rounded-full bg-emerald-400" />
              </span>
              Live
            </span>
          </div>

          <h2 className="mt-1.5 text-[26px] font-semibold tracking-tight text-white sm:text-[30px]">
            {greeting}, {firstName}
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {dateLabel} · Here is what needs you before you get back on site.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={onRefresh} disabled={refreshing}>
            <RefreshCw className={cn('size-3.5', refreshing && 'animate-spin')} />
            Refresh
          </Button>
          <Button asChild size="sm">
            <Link href="/dashboard/leads">
              Open pipeline
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        <StatusChip
          icon={Flame}
          label={`${hotLeads} hot leads`}
          tone={hotLeads > 0 ? 'emerald' : 'slate'}
        />
        <StatusChip
          icon={Clock3}
          label={`${awaiting} awaiting first reply`}
          tone={awaiting > 0 ? 'amber' : 'emerald'}
        />
        {failed > 0 ? (
          <StatusChip icon={TriangleAlert} label={`${failed} delivery failed`} tone="rose" />
        ) : null}
        <span className="ml-auto hidden text-[10px] text-slate-600 sm:block">
          Facebook lead forms, website enquiries and outbound activity in one place
        </span>
      </div>
    </header>
  );
}

const CHIP_TONES = {
  emerald: 'border-emerald-400/20 bg-emerald-400/8 text-emerald-300',
  amber: 'border-amber-400/20 bg-amber-400/8 text-amber-200',
  rose: 'border-rose-400/20 bg-rose-400/8 text-rose-200',
  slate: 'border-white/8 bg-white/4 text-slate-400',
} as const;

function StatusChip({
  icon: Icon,
  label,
  tone,
}: {
  readonly icon: typeof Flame;
  readonly label: string;
  readonly tone: keyof typeof CHIP_TONES;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-medium',
        CHIP_TONES[tone],
      )}
    >
      <Icon className="size-3" />
      {label}
    </span>
  );
}
