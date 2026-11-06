import type { ComponentType, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'primary',
  footer,
  className,
}: {
  readonly label: string;
  readonly value: ReactNode;
  readonly hint?: string;
  readonly icon?: ComponentType<{ className?: string }>;
  readonly tone?: 'primary' | 'emerald' | 'amber' | 'slate';
  readonly footer?: ReactNode;
  readonly className?: string;
}) {
  const tones = {
    primary: 'border-primary/20 bg-primary/10 text-primary-soft',
    emerald: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300',
    amber: 'border-amber-400/20 bg-amber-400/10 text-amber-300',
    slate: 'border-white/10 bg-white/5 text-slate-300',
  } as const;

  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-xl border border-white/8 bg-card/60 p-4 shadow-card backdrop-blur-sm transition-colors hover:border-white/12',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">{label}</p>
        {Icon ? (
          <span className={cn('grid size-7 place-items-center rounded-md border', tones[tone])}>
            <Icon className="size-3.5" />
          </span>
        ) : null}
      </div>
      <div className="stat-value mt-2 text-2xl font-semibold text-white">{value}</div>
      {hint === undefined ? null : (
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{hint}</p>
      )}
      {footer === undefined ? null : <div className="mt-3">{footer}</div>}
    </div>
  );
}
