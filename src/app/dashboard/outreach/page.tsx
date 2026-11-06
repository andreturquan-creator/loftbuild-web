import type { Metadata } from 'next';
import { DataErrorState } from '@/components/layout/data-error';
import { OutreachWorkspace } from '@/components/outreach/outreach-workspace';
import { attempt, getServerApi } from '@/lib/api/server';
import { requireSession } from '@/lib/auth/session';
import { leadDisplayName } from '@/lib/presentation';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Outreach',
};

export default async function OutreachPage() {
  const session = await requireSession('/dashboard/outreach');
  const api = await getServerApi();
  const tenantId = session.user.tenantId;

  const [templatesResult, sequencesResult, messagesResult, leadsResult] = await Promise.all([
    attempt(api.outreach.listTemplates(tenantId, { limit: 100 })),
    attempt(api.outreach.listSequences(tenantId, { limit: 100 })),
    attempt(api.outreach.listMessages(tenantId, { limit: 60 })),
    attempt(api.discovery.listLeads(tenantId, 100)),
  ]);

  const leadNames: Record<string, string> = leadsResult.ok
    ? Object.fromEntries(leadsResult.data.leads.map((lead) => [lead.id, leadDisplayName(lead)]))
    : {};

  if (!templatesResult.ok) {
    return (
      <div className="space-y-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-primary-soft">
            Outreach
          </p>
          <h2 className="mt-1 text-xl font-semibold text-white">Speed-to-lead outreach</h2>
        </div>
        <DataErrorState
          error={templatesResult.error}
          title="The outreach desk could not be loaded"
          description="Templates are the foundation of every cadence and manual send. Check that the outreach module is enabled on the gateway."
        />
      </div>
    );
  }

  return (
    <OutreachWorkspace
      initialTemplates={templatesResult.data.templates}
      initialSequences={sequencesResult.ok ? sequencesResult.data.sequences : []}
      initialMessages={messagesResult.ok ? messagesResult.data.messages : []}
      leadNames={leadNames}
    />
  );
}
