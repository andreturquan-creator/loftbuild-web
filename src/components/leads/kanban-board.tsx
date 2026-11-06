'use client';

import { Inbox } from 'lucide-react';
import type { Lead, LeadEvaluation } from '@/lib/api/types';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';
import { LeadCard } from './lead-card';

export interface KanbanColumn {
  readonly key: string;
  readonly label: string;
  readonly hex: string;
  readonly leads: readonly Lead[];
  readonly highlight?: boolean;
}

export function KanbanBoard({
  columns,
  evaluationsByLead,
  campaignNames,
  selectedIds,
  onToggleSelect,
  onOpen,
}: {
  readonly columns: readonly KanbanColumn[];
  readonly evaluationsByLead: ReadonlyMap<string, LeadEvaluation>;
  readonly campaignNames: ReadonlyMap<string, string>;
  readonly selectedIds: ReadonlySet<string>;
  readonly onToggleSelect: (leadId: string) => void;
  readonly onOpen: (lead: Lead) => void;
}) {
  return (
    <div className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-3">
      {columns.map((column) => {
        const pipelineValue = column.leads.reduce((total, lead) => {
          const evaluation = evaluationsByLead.get(lead.id);
          return total + (evaluation?.budgetCents ?? 0);
        }, 0);

        return (
          <section
            key={column.key}
            aria-label={`${column.label}, ${column.leads.length} leads`}
            className={cn(
              'kanban-column flex w-[286px] shrink-0 flex-col rounded-xl transition-colors',
              column.highlight && 'kanban-column-active',
            )}
          >
            <header className="flex items-center justify-between gap-2 border-b border-white/6 px-3 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: column.hex, boxShadow: `0 0 10px ${column.hex}55` }}
                />
                <h3 className="truncate text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-300">
                  {column.label}
                </h3>
                <span className="rounded-full border border-white/8 bg-white/5 px-1.5 text-[9px] font-medium tabular-nums text-slate-400">
                  {column.leads.length}
                </span>
              </div>
              {pipelineValue > 0 ? (
                <span className="shrink-0 text-[9px] tabular-nums text-slate-500" title="Total budget across scored leads">
                  {formatCurrency(pipelineValue)}
                </span>
              ) : null}
            </header>

            <div className="flex min-h-[176px] max-h-[calc(100dvh-22rem)] flex-1 flex-col gap-2 overflow-y-auto p-2">
              {column.leads.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/6 px-3 py-8 text-center">
                  <Inbox className="size-4 text-slate-600" />
                  <p className="text-[10px] text-slate-600">No leads in this stage</p>
                </div>
              ) : (
                column.leads.map((lead) => (
                  <LeadCard
                    key={lead.id}
                    lead={lead}
                    evaluation={evaluationsByLead.get(lead.id)}
                    campaignName={
                      lead.campaignId === null ? undefined : campaignNames.get(lead.campaignId)
                    }
                    selected={selectedIds.has(lead.id)}
                    onToggleSelect={onToggleSelect}
                    onOpen={onOpen}
                  />
                ))
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
