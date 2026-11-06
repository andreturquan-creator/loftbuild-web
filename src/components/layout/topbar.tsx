'use client';

import { ChevronRight, Menu } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { Separator } from '@/components/ui/separator';
import { matchesPath, NAV_SECTIONS, PAGE_META } from '@/lib/navigation';
import { ConnectionStatus } from './connection-status';
import { UserMenu } from './user-menu';

export function Topbar({ onOpenNav }: { readonly onOpenNav: () => void }) {
  const pathname = usePathname();
  const meta = PAGE_META[pathname];
  const section = NAV_SECTIONS.find((group) =>
    group.items.some((item) => matchesPath(pathname, item.href)),
  );

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-white/6 bg-[#090a0f]/78 px-4 backdrop-blur-xl sm:px-6">
      <button
        type="button"
        onClick={onOpenNav}
        aria-label="Open navigation"
        className="rounded-md p-2 text-slate-400 transition-colors hover:bg-white/6 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35 lg:hidden"
      >
        <Menu className="size-4.5" />
      </button>

      <div className="flex min-w-0 flex-1 items-center gap-2">
        <span className="hidden items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.1em] text-slate-600 sm:flex">
          {section?.label ?? 'Workspace'}
          <ChevronRight className="size-3 text-slate-700" />
        </span>
        <h1 className="truncate text-[14px] font-semibold tracking-tight text-white">
          {meta?.title ?? 'Dashboard'}
        </h1>
      </div>

      <div className="flex items-center gap-2">
        <ConnectionStatus />
        <Separator orientation="vertical" className="mx-0.5 hidden h-5 sm:block" />
        <UserMenu />
      </div>
    </header>
  );
}
