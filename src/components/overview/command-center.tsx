'use client';

import {
  ArrowRight,
  Flame,
  PoundSterling,
  Target,
  Timer,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useActivityQuery, useCampaignsQuery, useEvaluationsQuery, useLeadsQuery } from '@/hooks/queries';
import type {
  AdAccount,
  Campaign,
  Lead,
  LeadEvaluation,
  OutboundMessage,
} from '@/lib/api/types';
import {
  buildLeadInsights,
  computeCommandMetrics,
  FIRST_RESPONSE_TARGET_MINUTES,
  summarizePipeline,
} from '@/lib/insights';
import {
  formatCompactCurrency,
  formatCurrencyWhole,
  formatNumber,
  formatResponseMinutes,
} from '@/lib/format';
import { LEAD_STATUS_META, leadDisplayName, WARMTH_META } from '@/lib/presentation';
import { cn } from '@/lib/utils';
import { useSession } from '@/providers/session-provider';
import { AdHubCard } from './ad-hub-card';
import { CommandHeader } from './command-header';
import { LiveActivityCard } from './live-activity-card';
import { MetricCard, SegmentBar, TargetBar } from './metric-card';
import { PipelineSnapshot } from './pipeline-snapshot';
import { SpeedToLeadPanel } from './speed-to-lead-panel';

const CPL_TARGET_CENTS = 50_000;

export function CommandCenter({
  greeting,
  dateLabel,
  initialLeads,
  initialEvaluations,
  initialCampaigns,
  initialMessages,
  initialAdAccounts,
}: {
  readonly greeting: string;
  readonly dateLabel: string;
  readonly initialLeads: readonly Lead[];
  readonly initialEvaluations: readonly LeadEvaluation[];
  readonly initialCampaigns: readonly Campaign[];
  readonly initialMessages: readonly OutboundMessage[];
  readonly initialAdAccounts: readonly AdAccount[];
}) {
  const { user, can } = useSession();
  const leadsQuery = useLeadsQuery(initialLeads);
  const evaluationsQuery = useEvaluationsQuery(initialEvaluations);
  const campaignsQuery = useCampaignsQuery(initialCampaigns);
  const activityQuery = useActivityQuery(initialMessages);

  const leads = leadsQuery.data ?? initialLeads;
  const evaluations = evaluationsQuery.data ?? initialEvaluations;
  const campaigns = campaignsQuery.data ?? initialCampaigns;
  const messages = activityQuery.data ?? initialMessages;
  const currency = initialAdAccounts[0]?.currency ?? 'GBP';

  const insights = useMemo(
    () => buildLeadInsights(leads, evaluations, messages),
    [leads, evaluations, messages],
  );
  const metrics = useMemo(
    () => computeCommandMetrics(insights, leads, campaigns, messages),
    [insights, leads, campaigns, messages],
  );
  const stages = useMemo(() => summarizePipeline(insights), [insights]);
  const leadNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const lead of leads) {
      map.set(lead.id, leadDisplayName(lead));
    }
    return map;
  }, [leads]);

  const [manualRefreshing, setManualRefreshing] = useState(false);
  const hasError =
    leadsQuery.isError ||
    evaluationsQuery.isError ||
    campaignsQuery.isError ||
    activityQuery.isError;

  const firstName = user.name.trim().split(/\s+/)[0] ?? 'there';
  const pipelineAverage =
    metrics.activeLeads === 0 ? 0 : Math.round(metrics.pipelineValueCents / metrics.activeLeads);

  const refresh = async (): Promise<void> => {
    setManualRefreshing(true);
    try {
      await Promise.all([
        leadsQuery.refetch(),
        evaluationsQuery.refetch(),
        campaignsQuery.refetch(),
        activityQuery.refetch(),
      ]);
    } finally {
      setManualRefreshing(false);
    }
  };

  const responseTone =
    metrics.medianResponseMinutes === null
      ? 'text-slate-400'
      : metrics.medianResponseMinutes <= FIRST_RESPONSE_TARGET_MINUTES
        ? 'text-emerald-300'
        : 'text-amber-300';

  const cpl = metrics.cplCents;
  const cplHealthy = cpl !== null && cpl <= CPL_TARGET_CENTS;

  const warmthSegments = [
    { key: 'hot', value: metrics.warmthCounts.hot, hex: WARMTH_META.hot.hex, label: 'Hot' },
    { key: 'warm', value: metrics.warmthCounts.warm, hex: WARMTH_META.warm.hex, label: 'Warm' },
    { key: 'cool', value: metrics.warmthCounts.cool, hex: WARMTH_META.cool.hex, label: 'Cool' },
    { key: 'cold', value: metrics.warmthCounts.cold, hex: WARMTH_META.cold.hex, label: 'Cold' },
  ];

  const stageSegments = stages.slice(0, 4).map((stage) => ({
    key: stage.status,
    value: stage.count,
    hex: LEAD_STATUS_META[stage.status].hex,
    label: LEAD_STATUS_META[stage.status].label,
  }));

  return (
    <>
      <CommandHeader
        greeting={greeting}
        firstName={firstName}
        dateLabel={dateLabel}
        hotLeads={metrics.hotLeads}
        awaiting={metrics.awaitingFirstTouch.length}
        failed={metrics.failedMessages}
        refreshing={manualRefreshing}
        onRefresh={refresh}
      />

      {hasError ? (
        <div className="mb-3 flex items-center gap-2 rounded-lg border border-amber-400/25 bg-amber-400/8 px-3 py-2 text-[11px] text-amber-200">
          <Zap className="size-3.5 shrink-0" />
          Live refresh failed — showing the last successful snapshot. The gateway connection is
          checked in the sidebar.
        </div>
      ) : null}

      {metrics.totalLeads === 0 ? (
        <section className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-white/10 bg-card/40 px-6 py-14 text-center">
          <span className="grid size-11 place-items-center rounded-full border border-primary/25 bg-primary/12 text-primary-soft">
            <Target className="size-5" />
          </span>
          <div>
            <h3 className="text-[15px] font-semibold text-white">Your command center is ready</h3>
            <p className="mx-auto mt-1 max-w-md text-[11px] leading-relaxed text-muted-foreground">
              Connect a Facebook ad account and publish a lead form. Enquiries will land here within
              seconds, scored, assigned a warmth level and pushed into a speed-to-lead cadence.
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild size="sm">
              <Link href="/dashboard/discovery">
                Connect Facebook Ads
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href="/dashboard/outreach">Set up outreach</Link>
            </Button>
          </div>
        </section>
      ) : (
        <>
          <div className="mb-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
            <MetricCard
              label="Hot leads now"
              value={formatNumber(metrics.hotLeads)}
              tone="emerald"
              icon={Flame}
              hint={
                <>
                  <span className="text-emerald-300/90">
                    {formatNumber(metrics.hotLeads)} hot
                  </span>{' '}
                  · {formatNumber(metrics.warmthCounts.warm)} warm ·{' '}
                  {formatNumber(metrics.capturedToday)} captured today
                </>
              }
              visual={<SegmentBar segments={warmthSegments} />}
            />
            <MetricCard
              label="Open pipeline"
              value={formatCompactCurrency(metrics.pipelineValueCents, currency)}
              tone="primary"
              icon={PoundSterling}
              hint={
                metrics.activeLeads === 0
                  ? 'No active enquiries in the pipeline'
                  : `${formatNumber(metrics.activeLeads)} active enquiries · avg ${formatCompactCurrency(pipelineAverage, currency)}`
              }
              trailing={
                <span className="mb-0.5 hidden whitespace-nowrap rounded-full border border-emerald-400/20 bg-emerald-400/8 px-1.5 py-0.5 text-[9px] font-medium text-emerald-300 sm:inline-flex">
                  {formatCompactCurrency(metrics.wonValueCents, currency)} won
                </span>
              }
              visual={<SegmentBar segments={stageSegments} />}
            />
            <MetricCard
              label="Median first reply"
              value={
                <span className={responseTone}>
                  {metrics.medianResponseMinutes === null
                    ? '—'
                    : formatResponseMinutes(metrics.medianResponseMinutes)}
                </span>
              }
              tone={responseTone.includes('amber') ? 'amber' : 'emerald'}
              icon={Timer}
              hint={
                metrics.slaCompliancePct === null
                  ? 'No outbound replies tracked yet'
                  : `${metrics.slaCompliancePct}% inside 5 min · ${formatNumber(metrics.respondedCount)} tracked`
              }
              visual={
                <SegmentBar
                  segments={metrics.responseBuckets.map((bucket) => ({
                    key: bucket.key,
                    value: bucket.count,
                    hex: bucket.hex,
                    label: bucket.label,
                  }))}
                />
              }
            />
            <MetricCard
              label="Cost per lead"
              value={
                <span
                  className={
                    cpl === null ? 'text-slate-400' : cplHealthy ? 'text-emerald-300' : 'text-amber-300'
                  }
                >
                  {cpl === null ? '—' : formatCurrencyWhole(cpl, currency)}
                </span>
              }
              tone={cpl === null ? 'slate' : cplHealthy ? 'emerald' : 'amber'}
              icon={cpl !== null && cplHealthy ? TrendingDown : TrendingUp}
              hint={`Blended across ${formatNumber(campaigns.length)} campaigns · target ${formatCurrencyWhole(CPL_TARGET_CENTS, currency)}`}
              visual={
                cpl === null ? (
                  <p className="text-[9px] text-slate-600">Sync campaigns to calculate CPL</p>
                ) : (
                  <TargetBar
                    value={cpl}
                    target={CPL_TARGET_CENTS}
                    healthy={cplHealthy}
                    formatValue={(value) => formatCurrencyWhole(value, currency)}
                  />
                )
              }
            />
          </div>

          <div className="grid gap-3 xl:grid-cols-12">
            <SpeedToLeadPanel
              metrics={metrics}
              currency={currency}
              className="xl:col-span-8 xl:h-[440px]"
            />
            <LiveActivityCard
              messages={messages}
              leadNames={leadNames}
              replies={metrics.replies}
              failed={metrics.failedMessages}
              className="xl:col-span-4 xl:h-[440px]"
            />
            <PipelineSnapshot
              stages={stages}
              currency={currency}
              pipelineValueCents={metrics.pipelineValueCents}
              wonValueCents={metrics.wonValueCents}
              convertedCount={metrics.convertedCount}
              averageScore={metrics.averageScore}
              totalLeads={metrics.totalLeads}
              className="xl:col-span-7 xl:h-[320px]"
            />
            <AdHubCard
              campaigns={campaigns}
              metrics={metrics}
              currency={currency}
              canManage={can('discovery:manage')}
              className="xl:col-span-5 xl:h-[320px]"
            />
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-[9px] text-slate-700">
            <span
              className={cn(
                'size-1 rounded-full',
                manualRefreshing ? 'bg-primary-soft' : 'bg-emerald-500/70',
              )}
              aria-hidden
            />
            {manualRefreshing
              ? 'Refreshing the operating picture…'
              : 'Live · lead pipeline polls every 15s · outreach every 5s'}
          </p>
        </>
      )}
    </>
  );
}
