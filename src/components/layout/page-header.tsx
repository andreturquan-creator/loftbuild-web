import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  className,
  children,
}: {
  readonly title: string;
  readonly description?: string;
  readonly actions?: ReactNode;
  readonly eyebrow?: string;
  readonly className?: string;
  readonly children?: ReactNode;
}) {
  return (
    <div className={cn('mb-6 space-y-4', className)}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          {eyebrow === undefined ? null : (
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-primary-soft">
              {eyebrow}
            </p>
          )}
          <h2 className="text-xl font-semibold tracking-tight text-white sm:text-[22px]">{title}</h2>
          {description === undefined ? null : (
            <p className="max-w-2xl text-[13px] leading-relaxed text-muted-foreground">{description}</p>
          )}
        </div>
        {actions === undefined ? null : (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
        )}
      </div>
      {children}
    </div>
  );
}
