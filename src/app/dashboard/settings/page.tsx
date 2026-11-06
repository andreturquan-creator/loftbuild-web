import type { Metadata } from 'next';
import { Lock } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { DataErrorState } from '@/components/layout/data-error';
import { SettingsWorkspace } from '@/components/settings/settings-workspace';
import { attempt, getServerApi } from '@/lib/api/server';
import { can } from '@/lib/auth/permissions';
import { requireSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Workspace settings',
};

export default async function SettingsPage() {
  const session = await requireSession('/dashboard/settings');

  if (!can(session.user.role, 'tenant:read')) {
    return (
      <div className="glass-panel mx-auto mt-10 max-w-lg rounded-xl p-8 text-center">
        <span className="mx-auto mb-4 grid size-11 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-400">
          <Lock className="size-5" />
        </span>
        <h2 className="text-lg font-semibold text-white">Workspace access is restricted</h2>
        <p className="mx-auto mt-2 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
          Your role cannot read this workspace&apos;s organization details. Ask an owner or admin to
          grant access.
        </p>
        <Button asChild className="mt-5" size="sm">
          <Link href="/dashboard/leads">Back to the pipeline</Link>
        </Button>
      </div>
    );
  }

  const api = await getServerApi();
  const tenantId = session.user.tenantId;
  const canReadBilling = can(session.user.role, 'billing:read');

  const [tenantResult, verificationResult, billingResult, plansResult] = await Promise.all([
    attempt(api.tenant.get(tenantId)),
    attempt(api.tenant.verify(tenantId)),
    canReadBilling ? attempt(api.billing.getTenantBilling(tenantId)) : Promise.resolve(null),
    canReadBilling ? attempt(api.billing.listPlans()) : Promise.resolve(null),
  ]);

  if (!tenantResult.ok) {
    return (
      <div className="space-y-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-primary-soft">
            Workspace
          </p>
          <h2 className="mt-1 text-xl font-semibold text-white">Workspace settings</h2>
        </div>
        <DataErrorState
          error={tenantResult.error}
          title="The workspace profile could not be loaded"
          description="The tenant module returned an error before the organization could be rendered. Check that the gateway is running and the tenant module is enabled."
        />
      </div>
    );
  }

  const planCode =
    billingResult?.ok === true
      ? (billingResult.data.subscription?.planCode ?? billingResult.data.entitlement.planCode ?? null)
      : null;

  const plan =
    planCode !== null && plansResult?.ok === true
      ? (plansResult.data.plans.find((entry) => entry.code === planCode) ?? null)
      : null;

  return (
    <SettingsWorkspace
      initialTenant={tenantResult.data}
      initialVerification={verificationResult.ok ? verificationResult.data : null}
      plan={plan}
    />
  );
}
