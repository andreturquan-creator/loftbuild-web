'use client';

import {
  CalendarClock,
  Flame,
  LayoutGrid,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Table2,
  Target,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { StatCard } from '@/components/ui/stat-card';
import { PageHeader } from '@/components/layout/page-header';
import { useCampaignsQuery, useEvaluationsQuery, useLeadsQuery } from '@/hooks/queries';
import type {
  Campaign,
  Lead,
  LeadEvaluation,
  LeadSource,
  LeadStatus,
  LeadWarmth,
} from '@/lib/api/types';
import { formatNumber } from '@/lib/format';
import { LEAD_SOURCES } from '@/lib/api/types';
import {
  LEAD_STATUS_META,
  LEAD_STATUS_ORDER,
  WARMTH_META,
  WARMTH_ORDER,
} from '@/lib/presentation';
import { cn } from '@/lib/utils';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { useSession } from '@/providers/session-provider';
import { LeadDetailSheet } from './lead-detail-sheet';
import { BulkOutreachDialog } from './bulk-outreach-dialog';
import { KanbanBoard, type KanbanColumn } from './kanban-board';
import { LeadTable } from './lead-table';

type WarmthFilter = 'all' | LeadWarmth;
type StageFilter = 'all' | LeadStatus;
type SourceFilter = 'all' | LeadSource;

function isCapturedToday(value: string): boolean {
  const date = new Date(value);
  const now = new Date();
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

export function LeadsWorkspace({
  initialLeads,
  initialEvaluations,
  initialCampaigns,
}: {
  readonly initialLeads: readonly Lead[];
  readonly initialEvaluations: readonly LeadEvaluation[];
  readonly initialCampaigns: readonly Campaign[];
}) {
  const { can } = useSession();
  const leadsQuery = useLeadsQuery(initialLeads);
  const evaluationsQuery = useEvaluationsQuery(initialEvaluations);
  const campaignsQuery = useCampaignsQuery(initialCampaigns);

  const leads = leadsQuery.data ?? initialLeads;
  const evaluations = evaluationsQuery.data ?? initialEvaluations;
  const campaigns = campaignsQuery.data ?? initialCampaigns;

  const view = useWorkspaceStore((state) => state.leadsView);
  const setView = useWorkspaceStore((state) => state.setLeadsView);
  const grouping = useWorkspaceStore((state) => state.boardGrouping);
  const setGrouping = useWorkspaceStore((state) => state.setBoardGrouping);

  const [search, setSearch] = useState('');
  const [warmthFilter, setWarmthFilter] = useState<WarmthFilter>('all');
  const [stageFilter, setStageFilter] = useState<StageFilter>('all');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [campaignFilter, setCampaignFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);

  const evaluationsByLead = useMemo(() => {
    const map = new Map<string, LeadEvaluation>();
    for (const evaluation of evaluations) {
      if (evaluation.leadId === null) {
        continue;
      }
      const current = map.get(evaluation.leadId);
      if (current === undefined || Date.parse(evaluation.evaluatedAt) > Date.parse(current.evaluatedAt)) {
        map.set(evaluation.leadId, evaluation);
      }
    }
    return map;
  }, [evaluations]);

  const campaignNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const campaign of campaigns) {
      map.set(campaign.id, campaign.name);
      map.set(campaign.externalCampaignId, campaign.name);
    }
    return map;
  }, [campaigns]);

  const campaignMatchers = useMemo(() => {
    if (campaignFilter === 'all') {
      return null;
    }
    const campaign = campaigns.find((entry) => entry.id === campaignFilter);
    if (campaign === undefined) {
      return new Set([campaignFilter]);
    }
    return new Set([campaign.id, campaign.externalCampaignId]);
  }, [campaignFilter, campaigns]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();

    return leads.filter((lead) => {
      const evaluation = evaluationsByLead.get(lead.id);
      const warmth = evaluation?.warmth ?? lead.warmth;

      if (warmthFilter !== 'all' && warmth !== warmthFilter) {
        return false;
      }
      if (stageFilter !== 'all' && lead.status !== stageFilter) {
        return false;
      }
      if (sourceFilter !== 'all' && lead.source !== sourceFilter) {
        return false;
      }
      if (campaignMatchers !== null) {
        if (lead.campaignId === null || !campaignMatchers.has(lead.campaignId)) {
          return false;
        }
      }
      if (needle.length === 0) {
        return true;
      }

      const haystack = [
        lead.fullName,
        lead.email,
        lead.phone,
        lead.postcode,
        lead.propertyType,
        lead.message,
        evaluation?.qualification,
        lead.campaignId === null ? null : campaignNames.get(lead.campaignId),
      ]
        .filter((value): value is string => typeof value === 'string' && value.length > 0)
        .join(' ')
        .toLowerCase();

      return haystack.includes(needle);
    });
  }, [
    leads,
    evaluationsByLead,
    warmthFilter,
    stageFilter,
    sourceFilter,
    campaignMatchers,
    campaignNames,
    search,
  ]);

  const sortedFiltered = useMemo(
    () => [...filtered].sort((a, b) => Date.parse(b.capturedAt) - Date.parse(a.capturedAt)),
    [filtered],
  );

  const columns = useMemo<readonly KanbanColumn[]>(() => {
    if (grouping === 'stage') {
      return LEAD_STATUS_ORDER.map((status) => ({
        key: status,
        label: LEAD_STATUS_META[status].label,
        hex: LEAD_STATUS_META[status].hex,
        leads: sortedFiltered.filter((lead) => lead.status === status),
        highlight: status === 'qualified',
      }));
    }

    return WARMTH_ORDER.map((warmth) => ({
      key: warmth,
      label: WARMTH_META[warmth].label,
      hex: WARMTH_META[warmth].hex,
      leads: sortedFiltered.filter((lead) => (evaluationsByLead.get(lead.id)?.warmth ?? lead.warmth) === warmth),
      highlight: warmth === 'hot',
    }));
  }, [grouping, sortedFiltered, evaluationsByLead]);

  const counts = useMemo(() => {
    const active = leads.filter((lead) =>
      lead.status === 'new' || lead.status === 'contact_attempted' || lead.status === 'qualified',
    );
    const activeIds = new Set(active.map((lead) => lead.id));
    const hot = leads.filter(
      (lead) =>
        activeIds.has(lead.id) &&
        (evaluationsByLead.get(lead.id)?.warmth ?? lead.warmth) === 'hot',
    );
    const today = leads.filter((lead) => isCapturedToday(lead.capturedAt));
    const scores = leads
      .map((lead) => evaluationsByLead.get(lead.id)?.score)
      .filter((score): score is number => score !== undefined);
    const averageScore =
      scores.length === 0 ? null : Math.round(scores.reduce((total, score) => total + score, 0) / scores.length);

    return { active: active.length, hot: hot.length, today: today.length, averageScore };
  }, [leads, evaluationsByLead]);

  const campaignsForFilter = useMemo(
    () => campaigns.map((campaign) => ({ id: campaign.id, name: campaign.name })),
    [campaigns],
  );

  const selectedLead = selectedLeadId === null ? null : (leads.find((lead) => lead.id === selectedLeadId) ?? null);
  const selectedLeads = leads.filter((lead) => selectedIds.has(lead.id));
  const selectedCampaignName =
    selectedLead === null || selectedLead.campaignId === null
      ? undefined
      : campaignNames.get(selectedLead.campaignId);
  const anyFilterActive =
    search.length > 0 ||
    warmthFilter !== 'all' ||
    stageFilter !== 'all' ||
    sourceFilter !== 'all' ||
    campaignFilter !== 'all';

  const refresh = (): void => {
    void Promise.all([
      leadsQuery.refetch(),
      evaluationsQuery.refetch(),
      campaignsQuery.refetch(),
    ]);
  };

  const toggleSelect = (leadId: string): void => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(leadId)) {
        next.delete(leadId);
      } else {
        next.add(leadId);
      }
      return next;
    });
  };

  const clearFilters = (): void => {
    setSearch('');
    setWarmthFilter('all');
    setStageFilter('all');
    setSourceFilter('all');
    setCampaignFilter('all');
  };

  const fetching = leadsQuery.isFetching || evaluationsQuery.isFetching || campaignsQuery.isFetching;

  return (
    <>
      <PageHeader
        eyebrow="Acquisition"
        title="Scored lead pipeline"
        description="Every enquiry captured from Facebook Ads and the website, graded by the AI engine and ordered for speed-to-lead follow-up."
        actions={
          <>
            <Badge variant="outline" className="hidden gap-1.5 px-2.5 py-1 text-[10px] md:flex">
              <CalendarClock className="size-3" />
              Updated {leads.length === 0 ? '—' : 'live'}
            </Badge>
            <Button variant="outline" size="sm" onClick={refresh} disabled={fetching}>
              <RefreshCw className={cn('size-3.5', fetching && 'animate-spin')} />
              Refresh
            </Button>
            <Button size="sm" onClick={() => setBulkOpen(true)} disabled={selectedIds.size === 0}>
              <Send className="size-3.5" />
              Bulk follow-up
            </Button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Active pipeline"
          value={formatNumber(counts.active)}
          hint={`${counts.today} captured today`}
          icon={Target}
        />
        <StatCard
          label="Hot leads"
          value={formatNumber(counts.hot)}
          hint="Highest AI warmth — call first"
          icon={Flame}
          tone="emerald"
        />
        <StatCard
          label="Average AI score"
          value={counts.averageScore === null ? '—' : `${counts.averageScore}`}
          hint={counts.averageScore === null ? 'No evaluations yet' : 'Across scored leads'}
          icon={Sparkles}
          tone="amber"
        />
        <StatCard
          label="In view"
          value={formatNumber(filtered.length)}
          hint={`${leads.length} total leads`}
          icon={LayoutGrid}
          tone="slate"
        />
      </div>

      <div className="mb-4 flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[210px] max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-500" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, email, postcode, campaign…"
              className="pl-8"
              aria-label="Search leads"
            />
            {search.length > 0 ? (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-500 hover:text-white"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>

          <Select value={warmthFilter} onValueChange={(value) => setWarmthFilter(value as WarmthFilter)}>
            <SelectTrigger className="w-[132px]">
              <SelectValue placeholder="Warmth" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All warmth</SelectItem>
              {WARMTH_ORDER.map((warmth) => (
                <SelectItem key={warmth} value={warmth}>
                  {WARMTH_META[warmth].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={stageFilter} onValueChange={(value) => setStageFilter(value as StageFilter)}>
            <SelectTrigger className="w-[142px]">
              <SelectValue placeholder="Stage" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All stages</SelectItem>
              {LEAD_STATUS_ORDER.map((status) => (
                <SelectItem key={status} value={status}>
                  {LEAD_STATUS_META[status].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={sourceFilter} onValueChange={(value) => setSourceFilter(value as SourceFilter)}>
            <SelectTrigger className="w-[130px]">
              <SelectValue placeholder="Source" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All sources</SelectItem>
              {LEAD_SOURCES.map((source) => (
                <SelectItem key={source} value={source} className="capitalize">
                  {source}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={campaignFilter} onValueChange={setCampaignFilter}>
            <SelectTrigger className="w-[168px]">
              <SelectValue placeholder="Campaign" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All campaigns</SelectItem>
              {campaignsForFilter.map((campaign) => (
                <SelectItem key={campaign.id} value={campaign.id}>
                  {campaign.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {anyFilterActive ? (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="text-[11px]">
              <X className="size-3" />
              Clear
            </Button>
          ) : null}

          <div className="ml-auto flex items-center gap-1.5">
            {view === 'board' ? (
              <div className="flex items-center gap-1 rounded-md border border-white/8 bg-white/[0.02] p-0.5">
                {(['stage', 'warmth'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setGrouping(value)}
                    className={cn(
                      'rounded px-2 py-1 text-[10px] font-medium capitalize transition-colors',
                      grouping === value ? 'bg-white/8 text-white' : 'text-slate-500 hover:text-slate-300',
                    )}
                  >
                    {value}
                  </button>
                ))}
              </div>
            ) : null}

            <div className="flex items-center gap-1 rounded-md border border-white/8 bg-white/[0.02] p-0.5">
              <button
                type="button"
                onClick={() => setView('board')}
                aria-label="Board view"
                aria-pressed={view === 'board'}
                className={cn(
                  'rounded p-1.5 transition-colors',
                  view === 'board' ? 'bg-white/8 text-white' : 'text-slate-500 hover:text-slate-300',
                )}
              >
                <LayoutGrid className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setView('table')}
                aria-label="Table view"
                aria-pressed={view === 'table'}
                className={cn(
                  'rounded p-1.5 transition-colors',
                  view === 'table' ? 'bg-white/8 text-white' : 'text-slate-500 hover:text-slate-300',
                )}
              >
                <Table2 className="size-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-[10px] text-slate-600">
          <span>
            {filtered.length} of {leads.length} leads
            {selectedIds.size > 0 ? ` · ${selectedIds.size} selected` : ''}
          </span>
          <div className="flex items-center gap-2">
            {selectedIds.size > 0 ? (
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="text-slate-500 hover:text-slate-300"
              >
                Clear selection
              </button>
            ) : filtered.length > 0 ? (
              <button
                type="button"
                onClick={() => setSelectedIds(new Set(filtered.map((lead) => lead.id)))}
                className="text-slate-500 hover:text-slate-300"
              >
                Select all {filtered.length}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {leadsQuery.isError ? (
        <div className="mb-3 rounded-md border border-amber-400/25 bg-amber-400/8 px-3 py-2 text-[11px] text-amber-200">
          Refreshing failed — showing the last successful snapshot. Check the gateway connection.
        </div>
      ) : null}

      {leads.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No leads captured yet"
          description="Connect a Facebook ad account and publish a lead form. Enquiries will appear here within seconds of submission, graded by the AI engine."
          action={
            <div className="flex gap-2">
              <Button asChild size="sm">
                <a href="/dashboard/discovery">Connect Facebook Ads</a>
              </Button>
              <Button asChild size="sm" variant="outline">
                <a href="/dashboard/outreach">Set up outreach</a>
              </Button>
            </div>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No leads match these filters"
          description="Clear the search or widen the warmth and stage filters to see more of the pipeline."
          action={
            <Button size="sm" variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      ) : view === 'board' ? (
        <KanbanBoard
          columns={columns}
          evaluationsByLead={evaluationsByLead}
          campaignNames={campaignNames}
          selectedIds={selectedIds}
          onToggleSelect={toggleSelect}
          onOpen={(lead) => setSelectedLeadId(lead.id)}
        />
      ) : (
        <LeadTable
          leads={sortedFiltered}
          evaluationsByLead={evaluationsByLead}
          selectedIds={selectedIds}
          onToggleSelect={toggleSelect}
          onOpen={(lead) => setSelectedLeadId(lead.id)}
        />
      )}

      {selectedIds.size > 0 ? (
        <div className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/12 bg-[#12151f]/95 py-2 pl-4 pr-2 shadow-pop backdrop-blur-xl">
          <span className="text-[11px] text-slate-300">
            <span className="font-semibold text-white">{selectedIds.size}</span> selected
          </span>
          <span className="h-4 w-px bg-white/10" />
          <Button
            size="sm"
            variant="ghost"
            className="h-7 rounded-full px-2 text-[11px]"
            onClick={() => setSelectedIds(new Set())}
          >
            Clear
          </Button>
          <Button
            size="sm"
            className="h-7 rounded-full px-3 text-[11px]"
            onClick={() => setBulkOpen(true)}
            disabled={!can('outreach:manage')}
          >
            <Send className="size-3" />
            Send follow-up
          </Button>
        </div>
      ) : null}

      <LeadDetailSheet
        lead={selectedLead}
        evaluation={selectedLead === null ? undefined : evaluationsByLead.get(selectedLead.id)}
        campaignName={selectedCampaignName}
        open={selectedLead !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedLeadId(null);
          }
        }}
      />

      <BulkOutreachDialog
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        leads={selectedLeads}
        onCompleted={() => setSelectedIds(new Set())}
      />
    </>
  );
}
