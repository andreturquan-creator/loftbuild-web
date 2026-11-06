'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  BarChart3,
  Loader2,
  MousePointerClick,
  PoundSterling,
  RefreshCw,
  Target,
  TrendingUp,
  Unplug,
  Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { FacebookIcon } from '@/components/brand/facebook-icon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BarList, FunnelBars } from '@/components/ui/charts';
import { EmptyState } from '@/components/ui/empty-state';
import { StatCard } from '@/components/ui/stat-card';
import { PageHeader } from '@/components/layout/page-header';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAdAccountsQuery, useCampaignsQuery, queryKeys } from '@/hooks/queries';
import { api, ApiError } from '@/lib/api/browser';
import type { AdAccount, Campaign } from '@/lib/api/types';
import {
  formatCompact,
  formatCurrency,
  formatCurrencyWhole,
  formatDateTime,
  formatNumber,
  formatPercent,
  formatRelativeTime,
} from '@/lib/format';
import { AD_ACCOUNT_STATUS_BADGE } from '@/lib/presentation';
import { cn } from '@/lib/utils';
import { useSession } from '@/providers/session-provider';
import { BudgetControlPanel } from './budget-control-panel';
import { CampaignTable } from './campaign-table';
import { ConnectAccountSheet } from './connect-account-sheet';

function tokenWarning(account: AdAccount): string | null {
  if (account.status === 'revoked') {
    return 'Access revoked — reconnect required';
  }
  if (account.status === 'expired') {
    return 'Token expired — reconnect required';
  }
  if (account.tokenExpiresAt !== null) {
    const days = (Date.parse(account.tokenExpiresAt) - Date.now()) / 86_400_000;
    if (days < 7) {
      return `Token expires ${formatRelativeTime(account.tokenExpiresAt)}`;
    }
  }
  return null;
}

export function DiscoveryWorkspace({
  initialAdAccounts,
  initialCampaigns,
}: {
  readonly initialAdAccounts: readonly AdAccount[];
  readonly initialCampaigns: readonly Campaign[];
}) {
  const { user, can } = useSession();
  const queryClient = useQueryClient();
  const canManage = can('discovery:manage');

  const accountsQuery = useAdAccountsQuery(initialAdAccounts);
  const campaignsQuery = useCampaignsQuery(initialCampaigns);
  const accounts = accountsQuery.data ?? initialAdAccounts;
  const campaigns = campaignsQuery.data ?? initialCampaigns;

  const [connectOpen, setConnectOpen] = useState(false);
  const [disconnectTarget, setDisconnectTarget] = useState<AdAccount | null>(null);

  const currency = accounts[0]?.currency ?? 'GBP';

  const totals = useMemo(() => {
    const spendCents = campaigns.reduce((total, campaign) => total + campaign.spendCents, 0);
    const impressions = campaigns.reduce((total, campaign) => total + campaign.impressions, 0);
    const clicks = campaigns.reduce((total, campaign) => total + campaign.clicks, 0);
    const leads = campaigns.reduce((total, campaign) => total + campaign.leads, 0);
    const dailyBudgetCents = campaigns.reduce(
      (total, campaign) =>
        total + (campaign.status === 'active' ? (campaign.dailyBudgetCents ?? 0) : 0),
      0,
    );

    return {
      spendCents,
      impressions,
      clicks,
      leads,
      dailyBudgetCents,
      cpl: leads > 0 ? spendCents / leads : null,
      ctr: impressions > 0 ? (clicks / impressions) * 100 : null,
    };
  }, [campaigns]);

  const syncMutation = useMutation({
    mutationFn: async () => api.discovery.syncCampaigns(user.tenantId),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.campaigns(user.tenantId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.adAccounts(user.tenantId) });
      toast.success(`${result.syncedCampaigns} campaigns synced`, {
        description: `Delivery metrics refreshed at ${formatDateTime(result.syncedAt)}.`,
      });
    },
    onError: (error) => {
      toast.error('Campaign sync failed', {
        description: error instanceof ApiError ? error.problem.detail : 'Unexpected error.',
      });
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: async (account: AdAccount) =>
      api.discovery.disconnectAdAccount(user.tenantId, account.externalAccountId),
    onSuccess: (account) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.adAccounts(user.tenantId) });
      toast.success('Ad account disconnected', {
        description: `${account.accountName} will stop ingesting leads immediately.`,
      });
      setDisconnectTarget(null);
    },
    onError: (error) => {
      toast.error('Could not disconnect the account', {
        description: error instanceof ApiError ? error.problem.detail : 'Unexpected error.',
      });
    },
  });

  const warnings = accounts
    .map((account) => ({ account, warning: tokenWarning(account) }))
    .filter((entry): entry is { account: AdAccount; warning: string } => entry.warning !== null);

  return (
    <>
      <PageHeader
        eyebrow="Discovery"
        title="Ad performance"
        description="Facebook ad accounts, campaign delivery and the true cost of every form submission."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => syncMutation.mutate()}
              disabled={!canManage || accounts.length === 0 || syncMutation.isPending}
            >
              <RefreshCw className={cn('size-3.5', syncMutation.isPending && 'animate-spin')} />
              Sync campaigns
            </Button>
            <Button size="sm" onClick={() => setConnectOpen(true)} disabled={!canManage}>
              <FacebookIcon className="size-3.5" />
              Connect account
            </Button>
          </>
        }
      />

      {warnings.length > 0 ? (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-400/25 bg-amber-400/8 px-3 py-2.5 text-[11px] leading-relaxed text-amber-200">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
          <span>
            {warnings.length} ad account{warnings.length === 1 ? '' : 's'} need attention:{' '}
            {warnings.map((entry) => entry.account.accountName).join(', ')}. Lead ingestion stops
            when a token expires.
          </span>
        </div>
      ) : null}

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label="Spend"
          value={formatCurrency(totals.spendCents, currency)}
          hint={`${formatCurrency(totals.dailyBudgetCents, currency)}/day budget`}
          icon={PoundSterling}
        />
        <StatCard
          label="Impressions"
          value={formatCompact(totals.impressions)}
          hint={`${campaigns.length} campaigns`}
          icon={BarChart3}
          tone="slate"
        />
        <StatCard
          label="Clicks"
          value={formatCompact(totals.clicks)}
          hint={totals.ctr === null ? 'No impressions yet' : `${formatPercent(totals.ctr, 1)} CTR`}
          icon={MousePointerClick}
          tone="slate"
        />
        <StatCard
          label="Form submissions"
          value={formatNumber(totals.leads)}
          hint="Facebook lead forms"
          icon={Target}
          tone="emerald"
        />
        <StatCard
          label="Cost per lead"
          value={totals.cpl === null ? '—' : formatCurrencyWhole(totals.cpl, currency)}
          hint={totals.cpl === null ? 'Waiting for leads' : 'Blended across campaigns'}
          icon={TrendingUp}
          tone="amber"
        />
        <StatCard
          label="Daily budget"
          value={formatCurrency(totals.dailyBudgetCents, currency)}
          hint="Sum of active campaign budgets"
          icon={Wallet}
          tone="slate"
        />
      </div>

      <div className="mb-5 grid gap-3 xl:grid-cols-3">
        <section className="rounded-xl border border-white/8 bg-card/60 p-4">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
            Conversion funnel
          </h3>
          <p className="mb-3 text-[10px] text-slate-600">Normalised to impressions</p>
          <FunnelBars
            data={[
              { label: 'Impressions', value: totals.impressions },
              { label: 'Clicks', value: totals.clicks },
              { label: 'Form submissions', value: totals.leads },
            ]}
          />
        </section>

        <section className="rounded-xl border border-white/8 bg-card/60 p-4">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
            Leads by campaign
          </h3>
          <p className="mb-3 text-[10px] text-slate-600">Attributed form submissions</p>
          <BarList
            data={campaigns
              .slice()
              .sort((a, b) => b.leads - a.leads)
              .slice(0, 6)
              .map((campaign) => ({ label: campaign.name, value: campaign.leads }))}
            formatValue={(value) => formatNumber(value)}
            emptyLabel="No campaigns synced"
          />
        </section>

        <section className="rounded-xl border border-white/8 bg-card/60 p-4">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
            Cost per lead
          </h3>
          <p className="mb-3 text-[10px] text-slate-600">Lower is better — campaign level</p>
          <BarList
            data={campaigns
              .filter((campaign) => campaign.leads > 0)
              .slice()
              .sort((a, b) => b.spendCents / b.leads - a.spendCents / a.leads)
              .slice(0, 6)
              .map((campaign) => ({
                label: campaign.name,
                value: campaign.spendCents / campaign.leads,
              }))}
            formatValue={(value) => formatCurrency(value, currency)}
            emptyLabel="No leads attributed yet"
          />
        </section>
      </div>

      <BudgetControlPanel campaigns={campaigns} currency={currency} canManage={canManage} />

      <section className="mb-5">
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
            Ad accounts
          </h3>
          <span className="text-[10px] text-slate-600">{accounts.length} connected</span>
        </div>

        {accounts.length === 0 ? (
          <EmptyState
            icon={FacebookIcon}
            title="No Facebook ad account connected"
            description="Connect an account to ingest lead-form submissions in real time, sync campaign spend and manage daily budgets."
            action={
              <Button size="sm" onClick={() => setConnectOpen(true)} disabled={!canManage}>
                <FacebookIcon className="size-3.5" />
                Connect Facebook Ads
              </Button>
            }
          />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {accounts.map((account) => {
              const warning = tokenWarning(account);
              return (
                <article
                  key={account.id}
                  className="rounded-xl border border-white/8 bg-card/60 p-4 shadow-card"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-primary/25 bg-primary/12 text-primary-soft">
                        <FacebookIcon className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-white">
                          {account.accountName}
                        </p>
                        <p className="truncate font-mono text-[9px] text-slate-500">
                          {account.externalAccountId}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={AD_ACCOUNT_STATUS_BADGE[account.status] ?? 'muted'}>
                        {account.status}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Disconnect ${account.accountName}`}
                        disabled={!canManage}
                        onClick={() => setDisconnectTarget(account)}
                      >
                        <Unplug className="size-3.5" />
                      </Button>
                    </div>
                  </div>

                  {warning === null ? null : (
                    <p className="mt-2 flex items-center gap-1 rounded border border-amber-400/20 bg-amber-400/8 px-2 py-1 text-[10px] text-amber-200">
                      <AlertTriangle className="size-3" />
                      {warning}
                    </p>
                  )}

                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-white/6 pt-2.5 text-[10px]">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-600">Currency</dt>
                      <dd className="text-slate-300">{account.currency}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-600">Time zone</dt>
                      <dd className="truncate text-slate-300">{account.timezone}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-600">Page</dt>
                      <dd className="font-mono text-slate-300">{account.pageId ?? '—'}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-600">Last sync</dt>
                      <dd className="text-slate-300">
                        {account.lastSyncedAt === null
                          ? 'Never'
                          : formatRelativeTime(account.lastSyncedAt)}
                      </dd>
                    </div>
                  </dl>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
            Campaigns
          </h3>
          <span className="text-[10px] text-slate-600">
            {campaigns.length} · spend in {currency.toUpperCase()}
          </span>
        </div>
        <CampaignTable campaigns={campaigns} currency={currency} canManage={canManage} />
      </section>

      <ConnectAccountSheet open={connectOpen} onOpenChange={setConnectOpen} />

      <Dialog
        open={disconnectTarget !== null}
        onOpenChange={(open) => (open ? undefined : setDisconnectTarget(null))}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Disconnect this ad account?</DialogTitle>
            <DialogDescription>
              {disconnectTarget?.accountName} will stop ingesting Facebook lead-form submissions.
              Historical leads and campaigns are retained, and the account token is revoked at the
              gateway.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setDisconnectTarget(null)}>
              Keep connected
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={disconnectMutation.isPending}
              onClick={() => {
                if (disconnectTarget !== null) {
                  disconnectMutation.mutate(disconnectTarget);
                }
              }}
            >
              {disconnectMutation.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Unplug className="size-3.5" />
              )}
              Disconnect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
