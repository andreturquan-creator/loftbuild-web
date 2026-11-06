'use client';

import { PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import Link from 'next/link';
import { Logo } from '@/components/brand/logo';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { ConnectionStatus } from './connection-status';
import { NavList } from './nav-list';
import { TenantSwitcher } from './tenant-switcher';

export function AppSidebar({
  collapsed = false,
  mobile = false,
  onNavigate,
}: {
  readonly collapsed?: boolean;
  readonly mobile?: boolean;
  readonly onNavigate?: () => void;
}) {
  const toggleSidebar = useWorkspaceStore((state) => state.toggleSidebar);

  return (
    <div className="flex h-full flex-col bg-[#0a0c12]/70">
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-white/6',
          collapsed ? 'justify-center px-2' : 'justify-between pl-4 pr-3',
          mobile && 'pr-12',
        )}
      >
        <Link
          href="/dashboard"
          onClick={onNavigate}
          aria-label="LoftBuild.os home"
          className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35"
        >
          <Logo compact={collapsed} />
        </Link>

        {mobile ? (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation"
            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-white/6 hover:text-white lg:hidden"
          >
            <X className="size-4" />
          </button>
        ) : collapsed ? null : (
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Collapse sidebar"
            className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-white/6 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35"
          >
            <PanelLeftClose className="size-4" />
          </button>
        )}
      </div>

      <div className={cn('shrink-0 px-3 pt-4', collapsed && 'px-2')}>
        <TenantSwitcher collapsed={collapsed} />
      </div>

      <div className="mt-5 min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-2.5 pb-4">
        <NavList
          collapsed={collapsed}
          {...(onNavigate === undefined ? {} : { onNavigate })}
        />
      </div>

      <div
        className={cn(
          'shrink-0 border-t border-white/6 p-3',
          collapsed ? 'flex flex-col items-center gap-2' : 'space-y-2.5',
        )}
      >
        <div className={cn(collapsed ? '' : 'flex items-center justify-between')}>
          <ConnectionStatus compact={collapsed} />
          {collapsed ? <span className="h-px w-6 bg-white/6" aria-hidden /> : null}
        </div>

        {collapsed ? null : (
          <div className="flex items-center justify-between px-0.5">
            <p className="text-[10px] text-slate-600">Phase 7 · v0.1.0</p>
            <p className="text-[10px] text-slate-600">LoftBuild.os</p>
          </div>
        )}

        {!mobile ? (
          collapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={toggleSidebar}
                  aria-label="Expand sidebar"
                  className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-white/6 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35"
                >
                  <PanelLeftOpen className="size-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">Expand sidebar</TooltipContent>
            </Tooltip>
          ) : null
        ) : null}
      </div>
    </div>
  );
}
