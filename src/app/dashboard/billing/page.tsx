import type { Metadata } from 'next';
import { Lock } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { DataErrorState } from '@/components/layout/data-error';
import { BillingWorkspace } from '@/components/billing/billing-workspace';
import { attempt, getServerApi } from '@/lib/api/server';
import { can } from '@/lib/auth/permissions';
import { requireSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Billing & plan',
};

export default async function BillingPage() {
  const session = await requireSession('/dashboard/billing');

  if (!can(session.user.role, 'billing:read')) {
    return (
      <div className="glass-panel mx-auto mt-10 max-w-lg rounded-xl p-8 text-center">
        <span className="mx-auto mb-4 grid size-11 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-400">
          <Lock className="size-5" />
        </span>
        <h2 className="text-lg font-semibold text-white">Billing is restricted</h2>
        <p className="mx-auto mt-2 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
          Operators run the pipeline and outreach but cannot view invoices or change the plan. Ask a
          workspace owner or admin to manage billing.
        </p>
        <Button asChild className="mt-5" size="sm">
          <Link href="/dashboard/leads">Back to the pipeline</Link>
        </Button>
      </div>
    );
  }

  const api = await getServerApi();
  const tenantId = session.user.tenantId;

  const [plansResult, billingResult, invoicesResult] = await Promise.all([
    attempt(api.billing.listPlans()),
    attempt(api.billing.getTenantBilling(tenantId)),
    attempt(api.billing.listInvoices(tenantId, 24)),
  ]);

  if (!plansResult.ok) {
    return (
      <div className="space-y-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-primary-soft">
            Workspace
          </p>
          <h2 className="mt-1 text-xl font-semibold text-white">Billing &amp; plan</h2>
        </div>
        <DataErrorState
          error={plansResult.error}
          title="The plan catalogue could not be loaded"
          description="Billing read the plan catalogue from the gateway and failed. Check that the billing module is enabled and Stripe is configured."
        />
      </div>
    );
  }

  return (
    <BillingWorkspace
      initialBilling={billingResult.ok ? billingResult.data : null}
      initialPlans={plansResult.data.plans}
      initialInvoices={invoicesResult.ok ? invoicesResult.data.invoices : []}
    />
  );
}
