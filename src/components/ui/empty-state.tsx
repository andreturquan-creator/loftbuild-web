import type { ComponentType, ReactNode } from 'react';
import { cn } from '@/lib/utils';

type IconComponent = ComponentType<{ className?: string }>;

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  readonly icon: IconComponent;
  readonly title: string;
  readonly description: string;
  readonly action?: ReactNode;
  readonly className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-white/10 bg-white/[0.015] px-6 py-12 text-center',
        className,
      )}
    >
      <div className="grid size-11 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-400">
        <Icon className="size-5" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium text-white">{title}</p>
        <p className="mx-auto max-w-sm text-xs leading-relaxed text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}
