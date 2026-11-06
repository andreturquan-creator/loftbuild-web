import type { Metadata } from 'next';
import { DataErrorState } from '@/components/layout/data-error';
import { CommandCenter } from '@/components/overview/command-center';
import { attempt, getServerApi } from '@/lib/api/server';
import { can } from '@/lib/auth/permissions';
import { requireSession } from '@/lib/auth/session';
import { greetingForHour } from '@/lib/insights';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Command center',
};

const LONDON = 'Europe/London';

function londonHour(date: Date): number {
  return Number(
    new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      hourCycle: 'h23',
      timeZone: LONDON,
    }).format(date),
  );
}

function londonDateLabel(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: LONDON,
  }).format(date);
}

export default async function CommandCenterPage() {
  const session = await requireSession('/dashboard');
  const api = await getServerApi();
  const tenantId = session.user.tenantId;
  const canReadAi = can(session.user.role, 'ai:read');
  const canReadOutreach = can(session.user.role, 'outreach:read');

  const [leadsResult, evaluationsResult, campaignsResult, messagesResult, accountsResult] =
    await Promise.all([
      attempt(api.discovery.listLeads(tenantId, 100)),
      canReadAi ? attempt(api.ai.listEvaluations(tenantId, 100)) : Promise.resolve(null),
      attempt(api.discovery.listCampaigns(tenantId, 100)),
      canReadOutreach
        ? attempt(api.outreach.listMessages(tenantId, { limit: 60 }))
        : Promise.resolve(null),
      attempt(api.discovery.listAdAccounts(tenantId)),
    ]);

  const now = new Date();

  if (!leadsResult.ok) {
    return (
      <div className="space-y-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-primary-soft">
            Command center
          </p>
          <h2 className="mt-1 text-xl font-semibold text-white">The operating picture is offline</h2>
        </div>
        <DataErrorState
          error={leadsResult.error}
          title="The command center could not load your pipeline"
          description="The discovery module returned an error before any leads could be read. Check that the gateway is running and the discovery module is enabled."
        />
      </div>
    );
  }

  return (
    <CommandCenter
      greeting={greetingForHour(londonHour(now))}
      dateLabel={londonDateLabel(now)}
      initialLeads={leadsResult.data.leads}
      initialEvaluations={evaluationsResult?.ok === true ? evaluationsResult.data.evaluations : []}
      initialCampaigns={campaignsResult.ok ? campaignsResult.data.campaigns : []}
      initialMessages={messagesResult?.ok === true ? messagesResult.data.messages : []}
      initialAdAccounts={accountsResult.ok ? accountsResult.data.adAccounts : []}
    />
  );
}
