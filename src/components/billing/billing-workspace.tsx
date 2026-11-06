'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  BadgeCheck,
  Check,
  CreditCard,
  FileText,
  Info,
  Loader2,
  Lock,
  Receipt,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { StatCard } from '@/components/ui/stat-card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { PageHeader } from '@/components/layout/page-header';
import { useBillingQuery, useInvoicesQuery, queryKeys } from '@/hooks/queries';
import { api, ApiError } from '@/lib/api/browser';
import type {
  BillingPlan,
  BillingPlanCode,
  Invoice,
  TenantBilling,
} from '@/lib/api/types';
import {
  PERMISSION_LABELS,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  ROLE_PERMISSIONS,
} from '@/lib/auth/permissions';
import { formatCurrency, formatDate, formatNumber } from '@/lib/format';
import { ENTITLEMENT_REASON_LABELS, INVOICE_STATUS_BADGE } from '@/lib/presentation';
import { cn } from '@/lib/utils';
import { useSession } from '@/providers/session-provider';

const ROLE_ORDER = ['owner', 'admin', 'operator'] as const;

function safeExternalUrl(value: string | null): string | null {
  if (value === null) {
    return null;
  }
  return /^https?:\/\//.test(value) ? value : null;
}

function PlanCard({
  plan,
  currency,
  current,
  liveSubscription,
  canManage,
  busy,
  onSelect,
  onPortalInfo,
}: {
  readonly plan: BillingPlan;
  readonly currency: string;
  readonly current: boolean;
  readonly liveSubscription: boolean;
  readonly canManage: boolean;
  readonly busy: boolean;
  readonly onSelect: (code: BillingPlanCode) => void;
  readonly onPortalInfo: () => void;
}) {
  return (
    <article
      className={cn(
        'relative flex flex-col rounded-xl border p-5 transition-colors',
        current
          ? 'border-primary/40 bg-primary/[0.06] shadow-[0_0_0_1px_rgba(79,117,255,0.18),0_30px_80px_-48px_rgba(79,117,255,0.7)]'
          : 'border-white/8 bg-card/60 hover:border-white/14',
      )}
    >
      {current ? (
        <span className="absolute -top-2.5 left-4 rounded-full border border-primary/40 bg-[#0d1120] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-primary-soft">
          Current plan
        </span>
      ) : null}

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">{plan.name}</h3>
        {plan.code === 'growth' ? (
          <Badge variant="primary" className="gap-1 text-[9px]">
            <Sparkles className="size-2.5" />
            Popular
          </Badge>
        ) : null}
      </div>

      <p className="mt-1 min-h-8 text-[11px] leading-relaxed text-slate-500">{plan.description}</p>

      <div className="mt-4 flex items-baseline gap-1.5">
        <span className="text-2xl font-semibold tracking-tight text-white">
          {formatCurrency(plan.unitAmountCents, currency)}
        </span>
        <span className="text-[11px] text-slate-500">/ month</span>
      </div>
      <p className="mt-0.5 text-[9px] text-slate-600">Billed monthly · cancel any time</p>

      <ul className="mt-4 flex-1 space-y-2 border-t border-white/6 pt-4">
        {[
          `${formatNumber(plan.entitlements.activeCampaigns)} active campaigns`,
          `${formatNumber(plan.entitlements.qualifiedLeadsPerMonth)} qualified leads / month`,
          `${formatNumber(plan.entitlements.teamSeats)} team seats`,
          'AI lead scoring & warmth rubric',
          'SMS, email and WhatsApp outreach',
        ].map((feature) => (
          <li key={feature} className="flex items-start gap-1.5 text-[11px] text-slate-300">
            <Check className="mt-0.5 size-3 shrink-0 text-emerald-400" />
            {feature}
          </li>
        ))}
      </ul>

      <Button
        className="mt-5 w-full"
        size="sm"
        variant={current ? 'outline' : 'default'}
        disabled={busy || current || !canManage}
        onClick={() => {
          if (liveSubscription) {
            onPortalInfo();
            return;
          }
          onSelect(plan.code);
        }}
      >
        {busy ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : current ? (
          'Current plan'
        ) : liveSubscription ? (
          'Manage in portal'
        ) : (
          `Choose ${plan.name}`
        )}
      </Button>
    </article>
  );
}

export function BillingWorkspace({
  initialBilling,
  initialPlans,
  initialInvoices,
}: {
  readonly initialBilling: TenantBilling | null;
  readonly initialPlans: readonly BillingPlan[];
  readonly initialInvoices: readonly Invoice[];
}) {
  const { user, can } = useSession();
  const queryClient = useQueryClient();
  const canManage = can('billing:manage');

  const billingQuery = useBillingQuery(initialBilling ?? undefined);
  const invoicesQuery = useInvoicesQuery(initialInvoices);

  const billing = billingQuery.data ?? initialBilling;
  const plans = initialPlans;
  const invoices = invoicesQuery.data ?? initialInvoices;

  const [selectedPlan, setSelectedPlan] = useState<BillingPlanCode | null>(null);
  const [portalInfoOpen, setPortalInfoOpen] = useState(false);

  const subscription = billing?.subscription ?? null;
  const entitlement = billing?.entitlement;
  const currentPlanCode = subscription?.planCode ?? null;
  const liveSubscription = subscription !== null && subscription.status !== 'canceled';
  const currentPlan = plans.find((plan) => plan.code === currentPlanCode) ?? null;
  const currency = currentPlan?.currency ?? plans[0]?.currency ?? 'gbp';

  const checkoutMutation = useMutation({
    mutationFn: async (planCode: BillingPlanCode) => api.billing.startCheckout(user.tenantId, planCode),
    onSuccess: (session) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.billing(user.tenantId) });
      if (!/^https?:\/\//.test(session.url)) {
        toast.error('Checkout returned an unsafe URL');
        return;
      }
      window.location.assign(session.url);
    },
    onError: (error) => {
      toast.error('Could not start checkout', {
        description: error instanceof ApiError ? error.problem.detail : 'Unexpected error.',
      });
      setSelectedPlan(null);
    },
  });

  const seats = currentPlan?.entitlements.teamSeats ?? null;
  const renewsAt = subscription?.currentPeriodEnd ?? null;

  const roleMatrix = useMemo(
    () =>
      ROLE_ORDER.map((role) => ({
        role,
        label: ROLE_LABELS[role],
        description: ROLE_DESCRIPTIONS[role],
        permissions: ROLE_PERMISSIONS[role],
      })),
    [],
  );

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Billing & plan"
        description="Your subscription, entitlement, invoice history and the roles that consume seats."
        actions={
          <>
            <Badge variant="outline" className="hidden gap-1.5 px-2.5 py-1 text-[10px] sm:flex">
              <ShieldCheck className="size-3 text-emerald-400" />
              Stripe-secured
            </Badge>
            <Button variant="outline" size="sm" onClick={() => setPortalInfoOpen(true)}>
              <CreditCard className="size-3.5" />
              Billing portal
            </Button>
          </>
        }
      />

      {entitlement !== undefined && !entitlement.allowed ? (
        <div className="mb-4 rounded-lg border border-rose-400/25 bg-rose-500/8 px-4 py-3">
          <p className="flex items-center gap-1.5 text-[12px] font-medium text-rose-200">
            <Info className="size-3.5" />
            Workspace is not entitled
          </p>
          <p className="mt-0.5 text-[11px] text-rose-200/70">
            Reason: {ENTITLEMENT_REASON_LABELS[entitlement.reason]}. Choose a plan to restore access
            to lead ingestion and outreach.
          </p>
        </div>
      ) : null}

      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Current plan"
          value={currentPlan?.name ?? 'None'}
          hint={subscription === null ? 'No subscription yet' : `Status: ${subscription.status}`}
          icon={CreditCard}
        />
        <StatCard
          label="Renews"
          value={renewsAt === null ? '—' : formatDate(renewsAt)}
          hint={
            subscription?.cancelAtPeriodEnd === true
              ? 'Cancels at period end'
              : liveSubscription
                ? 'Auto-renews'
                : 'No renewal scheduled'
          }
          icon={BadgeCheck}
          tone="emerald"
        />
        <StatCard
          label="Seats included"
          value={seats === null ? '—' : formatNumber(seats)}
          hint={`${formatNumber(currentPlan?.entitlements.qualifiedLeadsPerMonth ?? 0)} qualified leads / month`}
          icon={Users}
          tone="slate"
        />
        <StatCard
          label="Invoices"
          value={formatNumber(invoices.length)}
          hint={invoices.length === 0 ? 'No billing history yet' : 'Latest 24 shown'}
          icon={Receipt}
          tone="amber"
        />
      </div>

      <div className="mb-6 grid gap-3 lg:grid-cols-3">
        {plans.map((plan) => (
          <PlanCard
            key={plan.code}
            plan={plan}
            currency={currency}
            current={plan.code === currentPlanCode}
            liveSubscription={liveSubscription}
            canManage={canManage}
            busy={checkoutMutation.isPending && selectedPlan === plan.code}
            onSelect={(code) => {
              setSelectedPlan(code);
              checkoutMutation.mutate(code);
            }}
            onPortalInfo={() => setPortalInfoOpen(true)}
          />
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="overflow-hidden rounded-xl border border-white/8 bg-card/50">
          <header className="flex items-center justify-between border-b border-white/8 px-4 py-3">
            <div>
              <h3 className="flex items-center gap-1.5 text-[12px] font-semibold text-white">
                <FileText className="size-3.5 text-slate-500" />
                Invoice history
              </h3>
              <p className="text-[10px] text-slate-600">Amounts in the plan currency, tax inclusive</p>
            </div>
            <span className="text-[10px] text-slate-600">{invoices.length} invoices</span>
          </header>

          {invoices.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="No invoices yet"
              description="Invoices appear here once Stripe issues the first billing period. Checkout and payment stay on Stripe."
              className="m-4 border-0 bg-transparent"
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Invoice</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Issued</TableHead>
                  <TableHead className="w-24">Links</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((invoice) => {
                  const hosted = safeExternalUrl(invoice.hostedInvoiceUrl);
                  const pdf = safeExternalUrl(invoice.invoicePdfUrl);
                  return (
                    <TableRow key={invoice.id}>
                      <TableCell className="font-mono text-[11px] text-slate-300">
                        {invoice.number ?? invoice.id.slice(0, 8)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={INVOICE_STATUS_BADGE[invoice.status] ?? 'muted'}>
                          {invoice.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-[11px] text-slate-200">
                        {formatCurrency(invoice.amountPaidCents || invoice.amountDueCents, invoice.currency)}
                      </TableCell>
                      <TableCell className="text-[10px] text-slate-500">
                        {invoice.periodStart === null || invoice.periodEnd === null
                          ? '—'
                          : `${formatDate(invoice.periodStart)} – ${formatDate(invoice.periodEnd)}`}
                      </TableCell>
                      <TableCell className="text-[10px] text-slate-500">
                        {formatDate(invoice.createdAt)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          {hosted === null ? null : (
                            <a
                              href={hosted}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] text-primary-soft hover:underline"
                            >
                              View
                            </a>
                          )}
                          {pdf === null ? null : (
                            <a
                              href={pdf}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] text-slate-400 hover:underline"
                            >
                              PDF
                            </a>
                          )}
                          {hosted === null && pdf === null ? (
                            <span className="text-[10px] text-slate-700">—</span>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </section>

        <section className="rounded-xl border border-white/8 bg-card/50">
          <header className="border-b border-white/8 px-4 py-3">
            <h3 className="flex items-center gap-1.5 text-[12px] font-semibold text-white">
              <Users className="size-3.5 text-slate-500" />
              Seat allocation
            </h3>
            <p className="text-[10px] text-slate-600">
              Membership is provisioned by your identity provider
            </p>
          </header>

          <div className="space-y-4 p-4">
            <div className="flex items-center justify-between rounded-lg border border-white/8 bg-white/[0.02] px-3 py-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.08em] text-slate-600">
                  Seats included
                </p>
                <p className="stat-value mt-0.5 text-xl font-semibold text-white">
                  {seats === null ? '—' : formatNumber(seats)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-[0.08em] text-slate-600">Assigned</p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                  <Lock className="size-3" />
                  via IdP
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {roleMatrix.map((entry) => (
                <div
                  key={entry.role}
                  className="rounded-lg border border-white/8 bg-white/[0.015] p-2.5"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-medium text-slate-200">{entry.label}</p>
                    <span className="text-[9px] text-slate-600">
                      {entry.permissions.length} permissions
                    </span>
                  </div>
                  <p className="mt-0.5 text-[9px] leading-relaxed text-slate-600">
                    {entry.description}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {entry.permissions.slice(0, 4).map((permission) => (
                      <span
                        key={permission}
                        className="rounded-full border border-white/8 bg-white/4 px-1.5 py-0.5 text-[8px] text-slate-400"
                      >
                        {PERMISSION_LABELS[permission]}
                      </span>
                    ))}
                    {entry.permissions.length > 4 ? (
                      <span className="rounded-full border border-white/8 bg-white/4 px-1.5 py-0.5 text-[8px] text-slate-500">
                        +{entry.permissions.length - 4}
                      </span>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            <p className="text-[9px] leading-relaxed text-slate-600">
              The gateway re-checks membership and role on every request. Changing a role in your IdP
              takes effect without redeploying the dashboard.
            </p>
          </div>
        </section>
      </div>

      <Dialog open={portalInfoOpen} onOpenChange={setPortalInfoOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Plan changes use the Stripe portal</DialogTitle>
            <DialogDescription>
              The API exposes checkout for a first subscription, but no billing-portal session yet.
              Existing subscribers must change or cancel through Stripe&apos;s hosted portal.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-md border border-white/8 bg-black/20 px-3 py-2.5 text-[11px] leading-relaxed text-slate-400">
            Ask your administrator to enable the Stripe customer portal and add a
            <code className="mx-1 rounded bg-white/6 px-1 font-mono text-[10px] text-primary-soft">
              POST /billing/tenants/:id/portal
            </code>
            endpoint. Until then, no plan mutation is attempted from this screen.
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setPortalInfoOpen(false)}>
              Close
            </Button>
            <Button size="sm" asChild>
              <Link href="/dashboard/leads">Back to pipeline</Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {billingQuery.isError ? (
        <p className="mt-4 text-[10px] text-amber-300">
          Billing summary refresh failed — showing the last snapshot. Verify the billing module is
          enabled on the gateway.
        </p>
      ) : null}
    </>
  );
}
