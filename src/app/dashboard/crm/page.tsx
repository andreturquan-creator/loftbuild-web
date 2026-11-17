import type { Metadata } from 'next';
import { CrmWorkspace } from '@/components/crm/crm-workspace';
import { DataErrorState } from '@/components/layout/data-error';
import { attempt, getServerApi } from '@/lib/api/server';
import { requireSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'CRM pipeline',
};

export default async function CrmPage() {
  const session = await requireSession('/dashboard/crm');
  const api = await getServerApi();

  const pipeline = await attempt(api.crm.getPipeline(session.user.tenantId, 100));

  if (!pipeline.ok) {
    return (
      <div className="space-y-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-primary-soft">
            Acquisition
          </p>
          <h2 className="mt-1 text-xl font-semibold text-white">The CRM pipeline could not load</h2>
        </div>
        <DataErrorState
          error={pipeline.error}
          title="The CRM module returned an error"
          description="Check that the gateway is running and the crm module is enabled, then refresh this page."
        />
      </div>
    );
  }

  return <CrmWorkspace tenantId={session.user.tenantId} initialPipeline={pipeline.data} />;
}
