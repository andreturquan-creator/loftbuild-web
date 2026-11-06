'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import {
  BadgeCheck,
  Building2,
  CalendarDays,
  Check,
  Copy,
  Fingerprint,
  KeyRound,
  Loader2,
  Minus,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Field, FormError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { api, ApiError } from '@/lib/api/browser';
import type {
  BillingPlan,
  Permission,
  Role,
  Tenant,
  TenantStatus,
  TenantVerification,
  TenantVerificationStatus,
} from '@/lib/api/types';
import { PERMISSIONS } from '@/lib/api/types';
import {
  PERMISSION_LABELS,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  ROLE_PERMISSIONS,
  ROLES,
} from '@/lib/auth/permissions';
import { formatDate, formatDateTime, formatNumber, initials } from '@/lib/format';
import { organizationSchema, type OrganizationValues } from '@/lib/validation/schemas';
import { cn } from '@/lib/utils';
import { useSession } from '@/providers/session-provider';

type BadgeVariant = NonNullable<BadgeProps['variant']>;

const TENANT_STATUS_META: Readonly<
  Record<TenantStatus, { readonly label: string; readonly badge: BadgeVariant }>
> = Object.freeze({
  active: { label: 'Active', badge: 'success' },
  suspended: { label: 'Suspended', badge: 'warning' },
  closed: { label: 'Closed', badge: 'muted' },
});

const VERIFICATION_META: Readonly<
  Record<
    TenantVerificationStatus,
    {
      readonly label: string;
      readonly description: string;
      readonly badge: BadgeVariant;
      readonly icon: LucideIcon;
      readonly tone: string;
    }
  >
> = Object.freeze({
  verified: {
    label: 'Verified',
    description:
      'Ownership and billing details are verified. Lead capture, AI grading and outreach dispatch are fully enabled.',
    badge: 'success',
    icon: BadgeCheck,
    tone: 'border-emerald-400/25 bg-emerald-400/8 text-emerald-300',
  },
  inactive: {
    label: 'Inactive',
    description:
      'Verification failed or the workspace is suspended. Billing entitlement and dispatch stay locked until this is resolved.',
    badge: 'destructive',
    icon: ShieldAlert,
    tone: 'border-rose-400/25 bg-rose-500/10 text-rose-300',
  },
  unknown: {
    label: 'Not checked yet',
    description:
      'The gateway has not confirmed this workspace. Run a check to refresh the verification status.',
    badge: 'muted',
    icon: ShieldQuestion,
    tone: 'border-white/10 bg-white/[0.03] text-slate-300',
  },
});

const PERMISSION_ROWS: readonly Permission[] = Object.values(PERMISSIONS);

function copyToClipboard(value: string, label: string): void {
  void navigator.clipboard
    .writeText(value)
    .then(() => toast.success(`${label} copied`))
    .catch(() => toast.error(`Could not copy the ${label.toLowerCase()}`));
}

/** Keeps a UUID readable in narrow cards; the full value stays on hover and copy. */
function truncateIdentifier(value: string): string {
  return value.length <= 22 ? value : `${value.slice(0, 12)}…${value.slice(-6)}`;
}

function errorDetail(error: unknown): string {
  return error instanceof ApiError ? error.problem.detail : 'Unexpected error. Please try again.';
}

function SectionCard({
  icon,
  title,
  description,
  action,
  children,
  className,
}: {
  readonly icon: ReactNode;
  readonly title: string;
  readonly description: string;
  readonly action?: ReactNode;
  readonly children: ReactNode;
  readonly className?: string;
}) {
  return (
    <Card className={cn('flex flex-col', className)}>
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-300">
            {icon}
          </span>
          <div className="min-w-0">
            <h3 className="text-[13px] font-semibold tracking-tight text-white">{title}</h3>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{description}</p>
          </div>
        </div>
        {action === undefined ? null : <div className="shrink-0">{action}</div>}
      </CardHeader>
      <CardContent className="flex-1">{children}</CardContent>
    </Card>
  );
}

function DetailRow({ label, children }: { readonly label: string; readonly children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-white/6 py-2.5 last:border-0 last:pb-0">
      <dt className="shrink-0 pt-0.5 text-[11px] text-slate-500">{label}</dt>
      <dd className="min-w-0 text-right text-[11px] leading-relaxed text-slate-200">{children}</dd>
    </div>
  );
}

function CopyButton({ value, label }: { readonly value: string; readonly label: string }) {
  return (
    <button
      type="button"
      onClick={() => copyToClipboard(value, label)}
      aria-label={`Copy ${label.toLowerCase()}`}
      title={`Copy ${label.toLowerCase()}`}
      className="rounded p-1 text-slate-500 transition-colors hover:bg-white/6 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35"
    >
      <Copy className="size-3" />
    </button>
  );
}

export interface SettingsWorkspaceProps {
  readonly initialTenant: Tenant;
  readonly initialVerification: TenantVerification | null;
  readonly plan: BillingPlan | null;
}

/**
 * Workspace settings.
 *
 * Organization details are the only mutable surface: the tenant adapter exposes
 * rename, verification and lifecycle, but no membership CRUD. Team access is
 * therefore presented as the real thing it is — the signed-in principal, the
 * plan's seat allowance and the gateway-enforced role matrix — rather than an
 * invite form the backend could not honour.
 */
export function SettingsWorkspace({
  initialTenant,
  initialVerification,
  plan,
}: SettingsWorkspaceProps) {
  const { user, authMode, can } = useSession();
  const router = useRouter();
  const canManage = can('tenant:manage');
  const canSeeBilling = can('billing:read');

  const tenant = initialTenant;
  const statusMeta = TENANT_STATUS_META[tenant.status];

  const [verification, setVerification] = useState<TenantVerification | null>(initialVerification);
  const verificationMeta = VERIFICATION_META[verification?.status ?? 'unknown'];
  const VerificationIcon = verificationMeta.icon;

  const form = useForm<OrganizationValues>({
    resolver: zodResolver(organizationSchema),
    defaultValues: { name: tenant.name },
  });

  useEffect(() => {
    form.reset({ name: tenant.name });
  }, [tenant.name, form]);

  const renameMutation = useMutation({
    mutationFn: (values: OrganizationValues) => api.tenant.rename(tenant.id, values.name),
    onSuccess: (updated) => {
      form.reset({ name: updated.name });
      toast.success('Workspace updated', {
        description: `This workspace now trades as ${updated.name}.`,
      });
      router.refresh();
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        const fields = error.fieldErrors();
        const nameError = fields.name;
        if (nameError !== undefined) {
          form.setError('name', { message: nameError });
        }
      }
      toast.error('Could not update the workspace', { description: errorDetail(error) });
    },
  });

  const verifyMutation = useMutation({
    mutationFn: () => api.tenant.verify(tenant.id),
    onSuccess: (result) => {
      setVerification(result);
      toast.success('Verification refreshed', {
        description: `Status: ${VERIFICATION_META[result.status].label}.`,
      });
    },
    onError: (error) => {
      toast.error('Verification check failed', { description: errorDetail(error) });
    },
  });

  const onSubmit = form.handleSubmit((values) => renameMutation.mutate(values));

  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <SectionCard
          icon={<Building2 className="size-4" />}
          title="Organization profile"
          description="The contractor business this workspace bills and dispatches for."
          action={
            <Badge variant={statusMeta.badge} className="gap-1.5">
              {statusMeta.label}
            </Badge>
          }
        >
          <form onSubmit={onSubmit} className="flex h-full flex-col gap-4" noValidate>
            <Field
              label="Workspace name"
              htmlFor="workspace-name"
              required
              hint={`${form.watch('name').length}/160`}
              error={form.formState.errors.name?.message}
            >
              <Input
                id="workspace-name"
                autoComplete="organization"
                disabled={!canManage || renameMutation.isPending}
                aria-invalid={form.formState.errors.name === undefined ? undefined : true}
                {...form.register('name')}
              />
            </Field>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Workspace slug" htmlFor="workspace-slug" hint="Immutable">
                <div className="relative">
                  <Input
                    id="workspace-slug"
                    value={tenant.slug}
                    readOnly
                    className="pr-9 font-mono text-[12px]"
                  />
                  <span className="absolute right-1 top-1/2 -translate-y-1/2">
                    <CopyButton value={tenant.slug} label="Slug" />
                  </span>
                </div>
              </Field>

              <Field label="Created" htmlFor="workspace-created">
                <div className="relative">
                  <Input
                    id="workspace-created"
                    value={formatDate(tenant.createdAt)}
                    readOnly
                    className="pr-9"
                  />
                  <CalendarDays className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-500" />
                </div>
              </Field>
            </div>

            <Field label="Workspace ID" htmlFor="workspace-id" hint="Quote this to support">
              <div className="relative">
                <Input
                  id="workspace-id"
                  value={tenant.id}
                  readOnly
                  className="pr-9 font-mono text-[11px]"
                />
                <span className="absolute right-1 top-1/2 -translate-y-1/2">
                  <CopyButton value={tenant.id} label="Workspace ID" />
                </span>
              </div>
            </Field>

            <FormError
              message={
                renameMutation.error === null || renameMutation.error === undefined
                  ? null
                  : errorDetail(renameMutation.error)
              }
            />

            <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-white/6 pt-4">
              <p className="flex items-center gap-1.5 text-[10px] text-slate-500">
                <KeyRound className="size-3" />
                {canManage
                  ? 'Only owners and admins can rename a workspace. The change is audited.'
                  : 'Your role can view this workspace but not rename it.'}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => form.reset({ name: tenant.name })}
                  disabled={!form.formState.isDirty || renameMutation.isPending}
                >
                  Reset
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={!canManage || !form.formState.isDirty || renameMutation.isPending}
                >
                  {renameMutation.isPending ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Save className="size-3.5" />
                  )}
                  Save changes
                </Button>
              </div>
            </div>
          </form>
        </SectionCard>

        <SectionCard
          icon={<Fingerprint className="size-4" />}
          title="Active tenant context"
          description="Requests are scoped to this workspace by the signed session token."
        >
          <dl>
            <DetailRow label="Workspace">
              <span className="font-medium text-white">{tenant.name}</span>
            </DetailRow>
            <DetailRow label="Workspace ID">
              <span className="inline-flex items-center gap-1 align-middle">
                <span
                  className="font-mono text-[10px] text-slate-300"
                  title={tenant.id}
                >
                  {truncateIdentifier(tenant.id)}
                </span>
                <CopyButton value={tenant.id} label="Workspace ID" />
              </span>
            </DetailRow>
            <DetailRow label="Status">
              <Badge variant={statusMeta.badge}>{statusMeta.label}</Badge>
            </DetailRow>
            <DetailRow label="Signed in as">
              <span className="block font-medium text-white">{user.name}</span>
              <span className="block truncate text-[10px] text-slate-500">{user.email}</span>
            </DetailRow>
            <DetailRow label="Role">
              <Badge variant="primary">{ROLE_LABELS[user.role]}</Badge>
            </DetailRow>
            <DetailRow label="Session">
              {authMode === 'dev' ? 'Development session' : 'OIDC single sign-on'}
            </DetailRow>
          </dl>

          <p className="mt-4 flex items-start gap-1.5 rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2 text-[10px] leading-relaxed text-slate-500">
            <ShieldCheck className="mt-px size-3 shrink-0 text-primary-soft" />
            <span>
              The gateway re-checks your role and workspace membership on every request. Switching
              to another workspace requires a session issued for it.
            </span>
          </p>
        </SectionCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <SectionCard
          icon={<Users className="size-4" />}
          title="Team & access"
          description="Who is signed in today, how many seats the plan includes, and what each role may do."
          action={
            <Badge variant="muted">
              {plan === null ? 'Seats unavailable' : `${formatNumber(plan.entitlements.teamSeats)} seats`}
            </Badge>
          }
        >
          <div className="flex items-center gap-3 rounded-lg border border-white/8 bg-white/[0.025] p-3">
            <Avatar className="size-9">
              <AvatarFallback>{initials(user.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-[13px] font-medium text-white">
                {user.name}
                <Badge variant="primary" className="text-[9px]">
                  {ROLE_LABELS[user.role]}
                </Badge>
              </p>
              <p className="truncate text-[11px] text-slate-500">{user.email}</p>
            </div>
            <Badge variant="success" className="shrink-0 gap-1">
              <Check className="size-2.5" />
              Active
            </Badge>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div className="rounded-lg border border-white/8 bg-black/20 p-3">
              <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                Seats included
              </p>
              <p className="mt-1 text-lg font-semibold tracking-tight text-white">
                {plan === null ? '—' : formatNumber(plan.entitlements.teamSeats)}
              </p>
              <p className="mt-0.5 text-[10px] text-slate-500">
                {plan === null
                  ? canSeeBilling
                    ? 'Plan not loaded'
                    : 'Billing access required'
                  : `${plan.name} plan`}
              </p>
            </div>
            <div className="rounded-lg border border-white/8 bg-black/20 p-3">
              <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                Access model
              </p>
              <p className="mt-1 text-lg font-semibold tracking-tight text-white">
                {ROLES.length} roles
              </p>
              <p className="mt-0.5 text-[10px] text-slate-500">
                {PERMISSION_ROWS.length} permissions, enforced at the gateway
              </p>
            </div>
          </div>

          <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-slate-500">
            <KeyRound className="mt-px size-3 shrink-0 text-slate-500" />
            <span>
              Teammates are provisioned by your identity provider. Ask your IdP administrator to add
              or remove a member; role changes take effect on their next token refresh.
            </span>
          </p>
        </SectionCard>

        <SectionCard
          icon={<VerificationIcon className="size-4" />}
          title="Ownership verification"
          description="Confirms this workspace can transact and dispatch outreach."
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => verifyMutation.mutate()}
              disabled={verifyMutation.isPending}
            >
              <RefreshCw className={cn('size-3.5', verifyMutation.isPending && 'animate-spin')} />
              Re-check
            </Button>
          }
        >
          <div className={cn('flex items-start gap-3 rounded-lg border p-3', verificationMeta.tone)}>
            <VerificationIcon className="mt-0.5 size-4 shrink-0" />
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-[12px] font-medium">
                {verificationMeta.label}
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
                {verificationMeta.description}
              </p>
            </div>
          </div>

          <dl className="mt-3">
            <DetailRow label="Last checked">
              {verification === null ? 'Never' : formatDateTime(verification.checkedAt)}
            </DetailRow>
            <DetailRow label="Workspace status">
              <Badge variant={statusMeta.badge}>{statusMeta.label}</Badge>
            </DetailRow>
          </dl>

          {verification?.tenantStatus !== undefined &&
          verification.tenantStatus !== tenant.status ? (
            <p className="mt-3 rounded-md border border-amber-400/25 bg-amber-400/8 px-3 py-2 text-[10px] leading-relaxed text-amber-200">
              The last check saw the workspace as {TENANT_STATUS_META[verification.tenantStatus].label.toLowerCase()}.
              Re-check to reconcile it with the current status.
            </p>
          ) : null}
        </SectionCard>
      </div>

      {canSeeBilling ? (
        <SectionCard
          icon={<Wallet className="size-4" />}
          title="Plan & seats"
          description="The commercial envelope this workspace runs inside."
          action={
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/billing">Manage plan</Link>
            </Button>
          }
        >
          {plan === null ? (
            <p className="rounded-lg border border-white/8 bg-white/[0.02] px-3 py-3 text-[11px] text-slate-400">
              No plan catalogue entry is attached to this workspace yet. Open billing to choose a
              plan or confirm the Stripe subscription.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-white/8 bg-black/20 p-3">
                <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                  Current plan
                </p>
                <p className="mt-1 text-[13px] font-semibold text-white">{plan.name}</p>
                <p className="mt-0.5 text-[10px] text-slate-500">{plan.code}</p>
              </div>
              <div className="rounded-lg border border-white/8 bg-black/20 p-3">
                <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                  Team seats
                </p>
                <p className="mt-1 text-lg font-semibold text-white">
                  {formatNumber(plan.entitlements.teamSeats)}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-500">Included in the subscription</p>
              </div>
              <div className="rounded-lg border border-white/8 bg-black/20 p-3">
                <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                  Qualified leads
                </p>
                <p className="mt-1 text-lg font-semibold text-white">
                  {formatNumber(plan.entitlements.qualifiedLeadsPerMonth)}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-500">Per month, across channels</p>
              </div>
            </div>
          )}
        </SectionCard>
      ) : null}

      <SectionCard
        icon={<ShieldCheck className="size-4" />}
        title="Roles & permissions"
        description="Mirrored from the backend principal matrix. The gateway remains the authority; this view explains what each teammate can do."
        action={<Badge variant="muted">{ROLES.length} roles</Badge>}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left">
            <thead>
              <tr className="border-b border-white/8">
                <th className="w-[46%] py-2 pr-3 text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                  Permission
                </th>
                {ROLES.map((role) => (
                  <th
                    key={role}
                    className="w-[18%] px-2 py-2 text-center text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-500"
                  >
                    {ROLE_LABELS[role]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERMISSION_ROWS.map((permission) => (
                <tr key={permission} className="border-b border-white/5 last:border-0">
                  <th
                    scope="row"
                    className="py-2 pr-3 text-[11px] font-normal text-slate-300"
                  >
                    {PERMISSION_LABELS[permission]}
                  </th>
                  {ROLES.map((role) => {
                    const allowed = ROLE_PERMISSIONS[role].includes(permission);
                    return (
                      <td key={role} className="px-2 py-2 text-center">
                        {allowed ? (
                          <Check
                            className="mx-auto size-3.5 text-emerald-400"
                            aria-label={`${ROLE_LABELS[role]} can ${PERMISSION_LABELS[permission].toLowerCase()}`}
                          />
                        ) : (
                          <Minus
                            className="mx-auto size-3.5 text-slate-700"
                            aria-label={`${ROLE_LABELS[role]} cannot ${PERMISSION_LABELS[permission].toLowerCase()}`}
                          />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 grid gap-2 border-t border-white/6 pt-4 sm:grid-cols-3">
          {ROLES.map((role: Role) => (
            <div key={role} className="rounded-lg border border-white/8 bg-white/[0.02] p-3">
              <p className="flex items-center gap-2 text-[11px] font-semibold text-white">
                {ROLE_LABELS[role]}
                <span className="text-[9px] font-normal text-slate-500">
                  {ROLE_PERMISSIONS[role].length} permissions
                </span>
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                {ROLE_DESCRIPTIONS[role]}
              </p>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
