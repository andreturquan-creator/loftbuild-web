'use client';

import { Building2, Check, ChevronsUpDown, Copy, CreditCard, Settings2 } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useSession } from '@/providers/session-provider';

const STATUS_DOT: Readonly<Record<string, string>> = {
  active: 'bg-emerald-400',
  suspended: 'bg-amber-400',
  closed: 'bg-slate-500',
};

/**
 * Workspace switcher.
 *
 * The gateway scopes every request to the `tenant_id` inside the OIDC token and
 * exposes no "list my workspaces" endpoint, so this surface presents the active
 * workspace and its context rather than pretending to switch tokens. Adding a
 * second workspace requires a new session from the IdP.
 */
export function TenantSwitcher({ collapsed = false }: { readonly collapsed?: boolean }) {
  const { tenant, can } = useSession();

  if (tenant === null) {
    return (
      <div
        className={cn(
          'flex items-center gap-2 rounded-lg border border-amber-400/20 bg-amber-400/8 text-[11px] text-amber-200',
          collapsed ? 'size-10 justify-center' : 'px-3 py-2',
        )}
      >
        <Building2 className="size-4 shrink-0" />
        {collapsed ? null : <span className="truncate">Workspace unavailable</span>}
      </div>
    );
  }

  const copyId = (): void => {
    void navigator.clipboard
      .writeText(tenant.id)
      .then(() => toast.success('Workspace ID copied'))
      .catch(() => toast.error('Could not copy the workspace ID'));
  };

  const trigger = (
    <button
      type="button"
      aria-label="Workspace menu"
      className={cn(
        'group flex w-full items-center gap-2.5 rounded-lg border border-white/8 bg-white/[0.025] text-left transition-colors hover:border-white/14 hover:bg-white/[0.045] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35',
        collapsed ? 'size-10 justify-center' : 'px-2.5 py-2',
      )}
    >
      <span className="grid size-7 shrink-0 place-items-center rounded-md border border-primary/25 bg-primary/12 text-[10px] font-semibold text-primary-soft">
        {tenant.name.slice(0, 2).toUpperCase()}
      </span>
      {collapsed ? null : (
        <>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 truncate text-[12px] font-medium text-white">
              {tenant.name}
              <span
                className={cn('size-1.5 shrink-0 rounded-full', STATUS_DOT[tenant.status] ?? 'bg-slate-500')}
                aria-hidden
              />
            </span>
            <span className="block truncate text-[10px] text-slate-500">{tenant.slug}</span>
          </span>
          <ChevronsUpDown className="size-3.5 shrink-0 text-slate-500 transition-colors group-hover:text-slate-300" />
        </>
      )}
    </button>
  );

  return (
    <DropdownMenu>
      {collapsed ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent side="right">
            <p className="font-medium text-white">{tenant.name}</p>
            <p className="text-slate-400">{tenant.slug}</p>
          </TooltipContent>
        </Tooltip>
      ) : (
        <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      )}

      <DropdownMenuContent align="start" className="w-[248px]">
        <DropdownMenuLabel>Workspace</DropdownMenuLabel>
        <DropdownMenuItem className="pointer-events-none focus:bg-transparent">
          <Check className="size-4 text-primary-soft" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] text-white">{tenant.name}</span>
            <span className="block truncate text-[10px] text-slate-500">{tenant.slug}</span>
          </span>
          <span className="rounded-full border border-white/10 bg-white/5 px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-slate-400">
            {tenant.status}
          </span>
        </DropdownMenuItem>

        <DropdownMenuSeparator className="my-1.5 h-px bg-white/8" />

        <DropdownMenuItem onSelect={copyId}>
          <Copy className="size-4" />
          Copy workspace ID
        </DropdownMenuItem>

        {can('tenant:read') ? (
          <DropdownMenuItem asChild>
            <Link href="/dashboard/settings">
              <Settings2 className="size-4" />
              Workspace settings
            </Link>
          </DropdownMenuItem>
        ) : null}

        {can('billing:read') ? (
          <DropdownMenuItem asChild>
            <Link href="/dashboard/billing">
              <CreditCard className="size-4" />
              Billing &amp; plan
            </Link>
          </DropdownMenuItem>
        ) : null}

        <DropdownMenuSeparator className="my-1.5 h-px bg-white/8" />

        <p className="px-2.5 py-2 text-[10px] leading-relaxed text-slate-500">
          Scoped to this workspace by your OIDC token. Switching requires a new session.
        </p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
