'use client';

import { ArrowUpDown, Check, ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScoreRing } from '@/components/ui/score';
import { WarmthBadge } from '@/components/ui/warmth-badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { Lead, LeadEvaluation, LeadStatus, LeadWarmth } from '@/lib/api/types';
import { formatCurrencyFromPence, formatDateTime, formatRelativeTime } from '@/lib/format';
import {
  LEAD_STATUS_META,
  leadDisplayName,
  leadInitials,
  propertyTypeLabel,
  SOURCE_META,
  WARMTH_META,
} from '@/lib/presentation';
import { cn } from '@/lib/utils';

type SortKey = 'name' | 'status' | 'warmth' | 'score' | 'capturedAt';

const PAGE_SIZE = 12;

const WARMTH_RANK: Readonly<Record<LeadWarmth, number>> = { hot: 4, warm: 3, cool: 2, cold: 1 };
const STATUS_ORDER: readonly LeadStatus[] = [
  'new',
  'contact_attempted',
  'qualified',
  'unqualified',
  'converted',
  'archived',
];

function SortButton({
  label,
  active,
  direction,
  onClick,
  className,
}: {
  readonly label: string;
  readonly active: boolean;
  readonly direction: 'asc' | 'desc';
  readonly onClick: () => void;
  readonly className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1 uppercase tracking-[0.1em] transition-colors hover:text-slate-300',
        active ? 'text-slate-200' : 'text-slate-500',
        className,
      )}
    >
      {label}
      <ArrowUpDown className={cn('size-2.5', active ? 'opacity-100' : 'opacity-40')} />
      <span className="sr-only">{direction === 'asc' ? 'ascending' : 'descending'}</span>
    </button>
  );
}

export function LeadTable({
  leads,
  evaluationsByLead,
  selectedIds,
  onToggleSelect,
  onOpen,
}: {
  readonly leads: readonly Lead[];
  readonly evaluationsByLead: ReadonlyMap<string, LeadEvaluation>;
  readonly selectedIds: ReadonlySet<string>;
  readonly onToggleSelect: (leadId: string) => void;
  readonly onOpen: (lead: Lead) => void;
}) {
  const [sortKey, setSortKey] = useState<SortKey>('capturedAt');
  const [direction, setDirection] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(0);

  const sorted = useMemo(() => {
    const rows = [...leads];
    const factor = direction === 'asc' ? 1 : -1;

    rows.sort((a, b) => {
      switch (sortKey) {
        case 'name':
          return leadDisplayName(a).localeCompare(leadDisplayName(b)) * factor;
        case 'status':
          return (STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)) * factor;
        case 'warmth':
          return (WARMTH_RANK[a.warmth] - WARMTH_RANK[b.warmth]) * factor;
        case 'score': {
          const scoreA = evaluationsByLead.get(a.id)?.score ?? -1;
          const scoreB = evaluationsByLead.get(b.id)?.score ?? -1;
          return (scoreA - scoreB) * factor;
        }
        case 'capturedAt':
        default:
          return (Date.parse(a.capturedAt) - Date.parse(b.capturedAt)) * factor;
      }
    });

    return rows;
  }, [leads, sortKey, direction, evaluationsByLead]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const visible = sorted.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);
  const allVisibleSelected =
    visible.length > 0 && visible.every((lead) => selectedIds.has(lead.id));

  const toggleSort = (key: SortKey): void => {
    if (sortKey === key) {
      setDirection((current) => (current === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setDirection(key === 'capturedAt' ? 'desc' : 'asc');
    }
    setPage(0);
  };

  if (leads.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-white/8 px-6 py-14 text-center">
        <Inbox className="size-5 text-slate-600" />
        <p className="text-sm font-medium text-slate-300">No leads match these filters</p>
        <p className="text-xs text-slate-500">Try clearing the search or widening the warmth filter.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-white/8 bg-card/50">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-8 pl-3">
              <button
                type="button"
                aria-label={allVisibleSelected ? 'Deselect all visible leads' : 'Select all visible leads'}
                aria-pressed={allVisibleSelected}
                onClick={() => {
                  for (const lead of visible) {
                    if (allVisibleSelected ? selectedIds.has(lead.id) : !selectedIds.has(lead.id)) {
                      onToggleSelect(lead.id);
                    }
                  }
                }}
                className={cn(
                  'grid size-4 place-items-center rounded border transition-colors',
                  allVisibleSelected
                    ? 'border-primary bg-primary text-white'
                    : 'border-white/20 bg-black/30 text-transparent hover:border-white/40',
                )}
              >
                <Check className="size-3" />
              </button>
            </TableHead>
            <TableHead>
              <SortButton
                label="Lead"
                active={sortKey === 'name'}
                direction={direction}
                onClick={() => toggleSort('name')}
              />
            </TableHead>
            <TableHead>
              <SortButton
                label="Stage"
                active={sortKey === 'status'}
                direction={direction}
                onClick={() => toggleSort('status')}
              />
            </TableHead>
            <TableHead>
              <SortButton
                label="Warmth"
                active={sortKey === 'warmth'}
                direction={direction}
                onClick={() => toggleSort('warmth')}
              />
            </TableHead>
            <TableHead className="text-right">
              <SortButton
                label="AI"
                active={sortKey === 'score'}
                direction={direction}
                onClick={() => toggleSort('score')}
                className="justify-end"
              />
            </TableHead>
            <TableHead>Property</TableHead>
            <TableHead>Budget</TableHead>
            <TableHead>
              <SortButton
                label="Captured"
                active={sortKey === 'capturedAt'}
                direction={direction}
                onClick={() => toggleSort('capturedAt')}
              />
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {visible.map((lead) => {
            const evaluation = evaluationsByLead.get(lead.id);
            const status = LEAD_STATUS_META[lead.status];
            const warmth = WARMTH_META[evaluation?.warmth ?? lead.warmth];
            const source = SOURCE_META[lead.source];
            const SourceIcon = source.icon;
            const selected = selectedIds.has(lead.id);

            return (
              <TableRow
                key={lead.id}
                className={cn('group cursor-pointer', selected && 'bg-primary/[0.04]')}
                onClick={() => onOpen(lead)}
              >
                <TableCell className="pl-3">
                  <button
                    type="button"
                    aria-label={selected ? `Deselect ${leadDisplayName(lead)}` : `Select ${leadDisplayName(lead)}`}
                    aria-pressed={selected}
                    onClick={(event) => {
                      event.stopPropagation();
                      onToggleSelect(lead.id);
                    }}
                    className={cn(
                      'grid size-4 place-items-center rounded border transition-colors',
                      selected
                        ? 'border-primary bg-primary text-white'
                        : 'border-white/20 bg-black/30 text-transparent hover:border-white/40',
                    )}
                  >
                    <Check className="size-3" />
                  </button>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <span
                      className="grid size-7 shrink-0 place-items-center rounded-full border text-[9px] font-semibold"
                      style={{
                        color: warmth.hex,
                        borderColor: `color-mix(in srgb, ${warmth.hex} 32%, transparent)`,
                        backgroundColor: `color-mix(in srgb, ${warmth.hex} 12%, transparent)`,
                      }}
                    >
                      {leadInitials(lead)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-white">
                        {leadDisplayName(lead)}
                      </p>
                      <p className="flex items-center gap-1 truncate text-[10px] text-slate-500">
                        <SourceIcon className="size-2.5" />
                        {lead.email ?? lead.phone ?? lead.postcode ?? 'No contact details'}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={status.badge}>{status.label}</Badge>
                </TableCell>
                <TableCell>
                  <WarmthBadge warmth={evaluation?.warmth ?? lead.warmth} size="xs" />
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end">
                    {evaluation === undefined ? (
                      <span className="text-[11px] text-slate-600">—</span>
                    ) : (
                      <ScoreRing score={evaluation.score} warmth={evaluation.warmth} size={30} />
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <span className="text-[11px] text-slate-300">
                    {propertyTypeLabel(lead.propertyType)}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="text-[11px] tabular-nums text-slate-300">
                    {formatCurrencyFromPence(evaluation?.budgetCents ?? null)}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="text-[11px] text-slate-400" title={formatDateTime(lead.capturedAt)}>
                    {formatRelativeTime(lead.capturedAt)}
                  </span>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <div className="flex items-center justify-between border-t border-white/6 px-4 py-2.5">
        <p className="text-[10px] text-slate-500">
          Showing{' '}
          <span className="text-slate-300">
            {safePage * PAGE_SIZE + 1}–{Math.min((safePage + 1) * PAGE_SIZE, sorted.length)}
          </span>{' '}
          of {sorted.length}
        </p>
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => setPage((current) => Math.max(0, current - 1))}
            disabled={safePage === 0}
            aria-label="Previous page"
          >
            <ChevronLeft />
          </Button>
          <span className="px-1 text-[10px] tabular-nums text-slate-400">
            {safePage + 1} / {pageCount}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}
            disabled={safePage >= pageCount - 1}
            aria-label="Next page"
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </div>
  );
}
