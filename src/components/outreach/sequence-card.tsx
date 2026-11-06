'use client';

import { Archive, ArrowRight, MoreHorizontal, Pause, Play, Timer, Workflow } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { MessageTemplate, Sequence, SequenceStatus } from '@/lib/api/types';
import { formatDelay, formatDuration, formatMinuteOfDay, humanize } from '@/lib/format';
import { CHANNEL_META, SEQUENCE_STATUS_BADGE, WARMTH_META } from '@/lib/presentation';
import { cn } from '@/lib/utils';

export type SequenceAction = 'activate' | 'pause' | 'archive';

function triggerSummary(sequence: Sequence): string {
  const parts: string[] = [];
  if (sequence.trigger.minWarmth !== null) {
    parts.push(`${WARMTH_META[sequence.trigger.minWarmth].label}+ warmth`);
  }
  if (sequence.trigger.minQualification !== null) {
    parts.push(`${humanize(sequence.trigger.minQualification)}+ qualification`);
  }
  return parts.length === 0 ? 'Every captured lead' : parts.join(' · ');
}

function statusActions(status: SequenceStatus): readonly SequenceAction[] {
  switch (status) {
    case 'draft':
      return ['activate', 'archive'];
    case 'active':
      return ['pause', 'archive'];
    case 'paused':
      return ['activate', 'archive'];
    case 'archived':
      return [];
  }
}

export function SequenceCard({
  sequence,
  templates,
  busy,
  onAction,
}: {
  readonly sequence: Sequence;
  readonly templates: readonly MessageTemplate[];
  readonly busy: boolean;
  readonly onAction: (sequence: Sequence, action: SequenceAction) => void;
}) {
  const duration = sequence.steps.reduce((total, step) => total + step.delayMinutes, 0);
  const actions = statusActions(sequence.status);

  return (
    <article className="group relative flex flex-col rounded-xl border border-white/8 bg-card/60 p-4 shadow-card backdrop-blur-sm transition-colors hover:border-white/14">
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="grid size-7 shrink-0 place-items-center rounded-md border border-primary/25 bg-primary/10 text-primary-soft">
              <Workflow className="size-3.5" />
            </span>
            <h3 className="truncate text-[13px] font-semibold text-white">{sequence.name}</h3>
            <Badge variant={SEQUENCE_STATUS_BADGE[sequence.status] ?? 'muted'}>{sequence.status}</Badge>
          </div>
          <p className="mt-1 truncate font-mono text-[9px] text-slate-600">{sequence.code}</p>
        </div>

        {actions.length > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Cadence actions" disabled={busy}>
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {actions.includes('activate') ? (
                <DropdownMenuItem onSelect={() => onAction(sequence, 'activate')}>
                  <Play className="size-3.5" />
                  Activate
                </DropdownMenuItem>
              ) : null}
              {actions.includes('pause') ? (
                <DropdownMenuItem onSelect={() => onAction(sequence, 'pause')}>
                  <Pause className="size-3.5" />
                  Pause
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuSeparator className="my-1 h-px bg-white/8" />
              <DropdownMenuItem variant="destructive" onSelect={() => onAction(sequence, 'archive')}>
                <Archive className="size-3.5" />
                Archive
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </header>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <Badge variant="outline" className="text-[9px]">
          {triggerSummary(sequence)}
        </Badge>
        <Badge variant="muted" className="gap-1 text-[9px]">
          <Timer className="size-2.5" />
          {duration === 0 ? 'Sends on capture' : `${formatDuration(duration)} total`}
        </Badge>
      </div>

      <div className="mt-3.5 flex items-start gap-1">
        {sequence.steps.map((step, index) => {
          const template = templates.find((entry) => entry.id === step.templateId);
          const channel = CHANNEL_META[step.channel];
          const Icon = channel.icon;
          return (
            <div key={`${sequence.id}-${step.stepNumber}`} className="flex min-w-0 flex-1 items-start gap-1">
              <div className="min-w-0 flex-1">
                <div
                  className={cn(
                    'flex items-center gap-1 rounded-md border px-1.5 py-1',
                    index === 0
                      ? 'border-primary/30 bg-primary/10'
                      : 'border-white/8 bg-white/[0.025]',
                  )}
                >
                  <Icon className="size-3 shrink-0" style={{ color: channel.hex }} />
                  <span className="truncate text-[9px] text-slate-300">
                    {template?.name ?? 'Missing template'}
                  </span>
                </div>
                <p className="mt-1 truncate pl-0.5 text-[8px] text-slate-600">
                  {step.delayMinutes === 0 ? 'on capture' : formatDelay(step.delayMinutes)}
                </p>
              </div>
              {index < sequence.steps.length - 1 ? (
                <ArrowRight className="mt-1.5 size-2.5 shrink-0 text-slate-700" />
              ) : null}
            </div>
          );
        })}
      </div>

      <footer className="mt-3.5 flex items-center justify-between border-t border-white/6 pt-2.5 text-[9px] text-slate-600">
        <span>
          {sequence.dailyLimit}/day · {formatMinuteOfDay(sequence.sendingWindow.startMinute)}–
          {formatMinuteOfDay(sequence.sendingWindow.endMinute)} {sequence.sendingWindow.timeZone}
        </span>
        <span className="shrink-0">{sequence.steps.length} touches</span>
      </footer>
    </article>
  );
}
