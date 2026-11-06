import type { Metadata } from 'next';
import { DataErrorState } from '@/components/layout/data-error';
import { LeadsWorkspace } from '@/components/leads/leads-workspace';
import { attempt, getServerApi } from '@/lib/api/server';
import { can } from '@/lib/auth/permissions';
import { requireSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Lead pipeline',
};

export default async function LeadsPage() {
  const session = await requireSession('/dashboard/leads');
  const api = await getServerApi();
  const tenantId = session.user.tenantId;
  const canReadAi = can(session.user.role, 'ai:read');

  const [leadsResult, evaluationsResult, campaignsResult] = await Promise.all([
    attempt(api.discovery.listLeads(tenantId, 100)),
    canReadAi ? attempt(api.ai.listEvaluations(tenantId, 100)) : Promise.resolve(null),
    attempt(api.discovery.listCampaigns(tenantId, 100)),
  ]);

  if (!leadsResult.ok) {
    return (
      <div className="space-y-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-primary-soft">
            Acquisition
          </p>
          <h2 className="mt-1 text-xl font-semibold text-white">Scored lead pipeline</h2>
        </div>
        <DataErrorState
          error={leadsResult.error}
          title="The lead pipeline could not be loaded"
          description="The discovery module returned an error before any leads could be rendered. Check that the gateway is running and the discovery module is enabled."
        />
      </div>
    );
  }

  return (
    <LeadsWorkspace
      initialLeads={leadsResult.data.leads}
      initialEvaluations={evaluationsResult?.ok === true ? evaluationsResult.data.evaluations : []}
      initialCampaigns={campaignsResult.ok ? campaignsResult.data.campaigns : []}
    />
  );
}
