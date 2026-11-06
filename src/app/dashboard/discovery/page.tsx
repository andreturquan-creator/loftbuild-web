import type { Metadata } from 'next';
import { DataErrorState } from '@/components/layout/data-error';
import { DiscoveryWorkspace } from '@/components/discovery/discovery-workspace';
import { attempt, getServerApi } from '@/lib/api/server';
import { requireSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Ad performance',
};

export default async function DiscoveryPage() {
  const session = await requireSession('/dashboard/discovery');
  const api = await getServerApi();
  const tenantId = session.user.tenantId;

  const [accountsResult, campaignsResult] = await Promise.all([
    attempt(api.discovery.listAdAccounts(tenantId)),
    attempt(api.discovery.listCampaigns(tenantId, 100)),
  ]);

  if (!accountsResult.ok) {
    return (
      <div className="space-y-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-primary-soft">
            Discovery
          </p>
          <h2 className="mt-1 text-xl font-semibold text-white">Ad performance</h2>
        </div>
        <DataErrorState
          error={accountsResult.error}
          title="Ad accounts could not be loaded"
          description="The discovery module returned an error before any ad account could be rendered. Check the gateway and the Facebook integration configuration."
        />
      </div>
    );
  }

  return (
    <DiscoveryWorkspace
      initialAdAccounts={accountsResult.data.adAccounts}
      initialCampaigns={campaignsResult.ok ? campaignsResult.data.campaigns : []}
    />
  );
}
