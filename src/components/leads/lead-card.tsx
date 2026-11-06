'use client';

import { ArrowUpRight, Check, MapPin, MessageSquare } from 'lucide-react';
import { WarmthBadge } from '@/components/ui/warmth-badge';
import type { Lead, LeadEvaluation } from '@/lib/api/types';
import { formatCurrencyFromPence, formatRelativeTime } from '@/lib/format';
import {
  detectLoftStyle,
  leadDisplayName,
  leadInitials,
  propertyTypeLabel,
  SOURCE_META,
  timelineLabel,
  WARMTH_META,
} from '@/lib/presentation';
import { cn } from '@/lib/utils';

export function LeadCard({
  lead,
  evaluation,
  campaignName,
  selected,
  onToggleSelect,
  onOpen,
}: {
  readonly lead: Lead;
  readonly evaluation: LeadEvaluation | undefined;
  readonly campaignName: string | undefined;
  readonly selected: boolean;
  readonly onToggleSelect: (leadId: string) => void;
  readonly onOpen: (lead: Lead) => void;
}) {
  const warmth = evaluation?.warmth ?? lead.warmth;
  const warmthMeta = WARMTH_META[warmth];
  const source = SOURCE_META[lead.source];
  const SourceIcon = source.icon;
  const loftStyle = detectLoftStyle(lead.message);

  return (
    <article
      className={cn(
        'group relative rounded-lg border border-white/8 bg-[#0f1219]/85 p-3 transition-all duration-150 hover:-translate-y-px hover:border-white/16 hover:bg-[#131722] hover:shadow-[0_14px_34px_-24px_rgba(0,0,0,0.9)]',
        selected && 'border-primary/45 bg-primary/[0.07] ring-1 ring-primary/25',
      )}
    >
      <button
        type="button"
        onClick={() => onOpen(lead)}
        className="absolute inset-0 z-20 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        aria-label={`Open details for ${leadDisplayName(lead)}`}
      />

      <div className="pointer-events-none relative z-10 flex items-start gap-2.5">        <span
          className="grid size-8 shrink-0 place-items-center rounded-full border text-[10px] font-semibold"
          style={{
            color: warmthMeta.hex,
            borderColor: `color-mix(in srgb, ${warmthMeta.hex} 32%, transparent)`,
            backgroundColor: `color-mix(in srgb, ${warmthMeta.hex} 12%, transparent)`,
          }}
        >
          {leadInitials(lead)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium leading-tight text-white">
            {leadDisplayName(lead)}
          </p>
          <p className="mt-0.5 flex items-center gap-1 truncate text-[10px] text-slate-500">
            <MapPin className="size-2.5 shrink-0" />
            {lead.postcode ?? 'No postcode'} · {source.label}
          </p>
        </div>

        <WarmthBadge
          warmth={warmth}
          score={evaluation?.score ?? null}
          size="sm"
          className="mt-0.5"
        />
      </div>

      <div className="relative z-10 mt-2.5 flex flex-wrap items-center gap-1.5">
        {evaluation === undefined ? (
          <span className="rounded-full border border-white/8 bg-white/4 px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-slate-500">
            Unscored
          </span>
        ) : (
          <span className="rounded-full border border-white/8 bg-white/4 px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-slate-400">
            {evaluation.qualification}
          </span>
        )}
        {campaignName === undefined ? null : (
          <span className="max-w-[140px] truncate rounded-full border border-white/8 bg-white/4 px-1.5 py-0.5 text-[9px] text-slate-400">
            {campaignName}
          </span>
        )}
      </div>

      <dl className="relative z-10 mt-2.5 grid grid-cols-3 gap-1.5 border-t border-white/6 pt-2">
        <div className="min-w-0">
          <dt className="text-[8px] uppercase tracking-[0.08em] text-slate-600">Property</dt>
          <dd className="truncate text-[10px] text-slate-300">
            {propertyTypeLabel(lead.propertyType)}
          </dd>
          {loftStyle === null ? null : (
            <dd className="mt-0.5 truncate text-[9px] text-primary-soft/85">{loftStyle}</dd>
          )}
        </div>
        <div className="min-w-0">
          <dt className="text-[8px] uppercase tracking-[0.08em] text-slate-600">Timeline</dt>
          <dd className="truncate text-[10px] text-slate-300">
            {evaluation === undefined ? '—' : timelineLabel(evaluation.timeline)}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-[8px] uppercase tracking-[0.08em] text-slate-600">Budget</dt>
          <dd className="truncate text-[10px] font-medium text-white">
            {formatCurrencyFromPence(evaluation?.budgetCents ?? null)}
          </dd>
        </div>
      </dl>

      <div className="relative z-10 mt-2 flex items-center justify-between text-[9px] text-slate-600">
        <span className="flex items-center gap-1.5">
          <SourceIcon className="size-2.5" />
          {formatRelativeTime(lead.capturedAt)}
          {lead.message === null ? null : <MessageSquare className="size-2.5 text-slate-500" />}
        </span>
        <span className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
          Open
          <ArrowUpRight className="size-2.5" />
        </span>
      </div>

      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onToggleSelect(lead.id);
        }}
        aria-label={selected ? `Deselect ${leadDisplayName(lead)}` : `Select ${leadDisplayName(lead)}`}
        aria-pressed={selected}
        className={cn(
          'absolute right-2 top-2 z-30 grid size-4 place-items-center rounded border transition-all',
          selected
            ? 'border-primary bg-primary text-white opacity-100'
            : 'border-white/20 bg-black/40 text-transparent opacity-0 hover:border-white/40 group-hover:opacity-100',
        )}
      >
        <Check className="size-3" />
      </button>
    </article>
  );
}
