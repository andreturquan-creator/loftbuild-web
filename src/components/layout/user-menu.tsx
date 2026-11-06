'use client';

import { CreditCard, LogOut, Settings2, ShieldCheck, UserRound } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ROLE_LABELS } from '@/lib/auth/permissions';
import { initials } from '@/lib/format';
import { useSession } from '@/providers/session-provider';

export function UserMenu() {
  const { user, can } = useSession();

  const copyUserId = (): void => {
    void navigator.clipboard
      .writeText(user.userId)
      .then(() => toast.success('User ID copied'))
      .catch(() => toast.error('Could not copy the user ID'));
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Account menu"
          className="flex items-center gap-2 rounded-full border border-white/8 bg-white/[0.025] py-1 pl-1 pr-2.5 transition-colors hover:border-white/16 hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35"
        >
          <Avatar className="size-7">
            <AvatarFallback>{initials(user.name)}</AvatarFallback>
          </Avatar>
          <span className="hidden text-[12px] font-medium text-slate-200 sm:inline">{user.name}</span>
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-[260px]">
        <DropdownMenuLabel>Signed in</DropdownMenuLabel>
        <div className="flex items-center gap-2.5 px-2.5 pb-2 pt-1">
          <Avatar className="size-9">
            <AvatarFallback>{initials(user.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium text-white">{user.name}</p>
            <p className="truncate text-[11px] text-slate-500">{user.email}</p>
          </div>
        </div>

        <div className="mx-2.5 mb-2 flex items-center justify-between rounded-md border border-white/8 bg-white/[0.03] px-2 py-1.5">
          <span className="flex items-center gap-1.5 text-[10px] text-slate-400">
            <ShieldCheck className="size-3 text-primary-soft" />
            Role
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-primary-soft">
            {ROLE_LABELS[user.role]}
          </span>
        </div>

        <DropdownMenuSeparator className="my-1.5 h-px bg-white/8" />

        <DropdownMenuItem onSelect={copyUserId}>
          <UserRound className="size-4" />
          Copy user ID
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

        <DropdownMenuItem asChild variant="destructive">
          <a href="/api/auth/logout">
            <LogOut className="size-4" />
            Sign out
          </a>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
