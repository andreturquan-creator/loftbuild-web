'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { matchesPath, NAV_SECTIONS, type NavItem } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { useSession } from '@/providers/session-provider';

function NavRow({
  item,
  active,
  collapsed,
  onNavigate,
}: {
  readonly item: NavItem;
  readonly active: boolean;
  readonly collapsed: boolean;
  readonly onNavigate?: () => void;
}) {
  const Icon = item.icon;

  const link = (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'group relative flex items-center gap-3 rounded-lg text-[13px] font-medium transition-all duration-150',
        collapsed ? 'mx-auto size-10 justify-center' : 'px-3 py-2',
        active
          ? 'border border-primary/25 bg-primary/12 text-white shadow-[0_10px_30px_-20px_rgba(79,117,255,0.9)]'
          : 'border border-transparent text-slate-400 hover:bg-white/[0.045] hover:text-white',
      )}
    >
      {active ? (
        <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary shadow-[0_0_12px_rgba(79,117,255,0.9)]" />
      ) : null}
      <Icon
        className={cn(
          'size-4 shrink-0 transition-colors',
          active ? 'text-primary-soft' : 'text-slate-500 group-hover:text-slate-300',
        )}
      />
      {collapsed ? null : <span className="truncate">{item.label}</span>}
    </Link>
  );

  if (!collapsed) {
    return link;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">
        <p className="font-medium text-white">{item.label}</p>
        <p className="text-slate-400">{item.description}</p>
      </TooltipContent>
    </Tooltip>
  );
}

export function NavList({
  collapsed = false,
  onNavigate,
}: {
  readonly collapsed?: boolean;
  readonly onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { can } = useSession();

  return (
    <nav className={cn('flex flex-col gap-5', collapsed && 'items-center')} aria-label="Primary">
      {NAV_SECTIONS.map((section) => {
        const items = section.items.filter((item) => can(item.permission));
        if (items.length === 0) {
          return null;
        }
        return (
          <div key={section.label} className={cn('flex flex-col gap-1', collapsed && 'items-center')}>
            {collapsed ? (
              <span className="mb-1 h-px w-6 bg-white/8" aria-hidden />
            ) : (
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-600">
                {section.label}
              </p>
            )}
            {items.map((item) => (
              <NavRow
                key={item.href}
                item={item}
                active={matchesPath(pathname, item.href)}
                collapsed={collapsed}
                {...(onNavigate === undefined ? {} : { onNavigate })}
              />
            ))}
          </div>
        );
      })}
    </nav>
  );
}
