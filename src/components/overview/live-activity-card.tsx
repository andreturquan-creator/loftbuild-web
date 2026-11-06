'use client';

import { ArrowUpRight, Inbox, Radio } from 'lucide-react';
import Link from 'next/link';
import { ActivityTimeline } from '@/components/outreach/activity-timeline';
import type { OutboundMessage } from '@/lib/api/types';
import { cn } from '@/lib/utils';

export function LiveActivityCard({
  messages,
  leadNames,
  replies,
  failed,
  className,
}: {
  readonly messages: readonly OutboundMessage[];
  readonly leadNames: ReadonlyMap<string, string>;
  readonly replies: number;
  readonly failed: number;
  readonly className?: string;
}) {
  const recent = messages.slice(0, 10);

  return (
    <section
      className={cn(
        'flex h-full flex-col overflow-hidden rounded-xl border border-white/8 bg-card/60 shadow-card',
        className,
      )}
      aria-label="Live outreach activity"
    >
      <header className="flex items-center justify-between gap-3 border-b border-white/8 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="relative flex size-2 shrink-0">
            <span className="absolute inline-flex size-2 animate-pulse-dot rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
          </span>
          <div className="min-w-0">
            <h3 className="flex items-center gap-1.5 text-[12px] font-semibold text-white">
              <Radio className="size-3 text-emerald-400" />
              Live activity
            </h3>
            <p className="truncate text-[9px] text-slate-600">
              SMS · Email · WhatsApp, refreshed every 5s
            </p>
          </div>
        </div>
        <Link
          href="/dashboard/outreach"
          className="flex shrink-0 items-center gap-1 text-[10px] font-medium text-slate-500 transition-colors hover:text-primary-soft"
        >
          Feed
          <ArrowUpRight className="size-3" />
        </Link>
      </header>

      {recent.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-6 py-10 text-center">
          <Inbox className="size-4 text-slate-600" />
          <p className="text-[11px] font-medium text-slate-300">No outreach yet</p>
          <p className="text-[9px] leading-relaxed text-slate-600">
            The first SMS, email or WhatsApp message will appear here the moment a cadence fires.
          </p>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto px-2.5 py-1.5">
          <ActivityTimeline
            messages={recent}
            leadNames={leadNames}
            dense
            showDayGroups={false}
          />
        </div>
      )}

      <footer className="flex items-center justify-between gap-2 border-t border-white/8 px-4 py-2.5 text-[9px]">
        <span className="text-slate-600">
          <span className="tabular-nums text-amber-300">{replies}</span> replies
          <span className="mx-1 text-slate-700">·</span>
          <span className={cn('tabular-nums', failed > 0 ? 'text-rose-300' : 'text-slate-500')}>
            {failed}
          </span>{' '}
          failed
        </span>
        <span className="text-slate-700">{messages.length} events in feed</span>
      </footer>
    </section>
  );
}
