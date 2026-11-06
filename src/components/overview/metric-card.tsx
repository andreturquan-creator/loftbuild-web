import type { ComponentType, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type MetricTone = 'emerald' | 'primary' | 'amber' | 'rose' | 'slate';

const TONE: Readonly<
  Record<MetricTone, { readonly hex: string; readonly icon: string; readonly bar: string }>
> = Object.freeze({
  emerald: {
    hex: '#10B981',
    icon: 'border-emerald-400/22 bg-emerald-400/10 text-emerald-300',
    bar: 'from-emerald-500 to-emerald-300',
  },
  primary: {
    hex: '#4F75FF',
    icon: 'border-primary/25 bg-primary/12 text-primary-soft',
    bar: 'from-primary-deep to-primary-soft',
  },
  amber: {
    hex: '#F59E0B',
    icon: 'border-amber-400/22 bg-amber-400/10 text-amber-300',
    bar: 'from-amber-500 to-amber-300',
  },
  rose: {
    hex: '#F43F5E',
    icon: 'border-rose-400/22 bg-rose-400/10 text-rose-300',
    bar: 'from-rose-500 to-rose-300',
  },
  slate: {
    hex: '#94A3B8',
    icon: 'border-white/10 bg-white/5 text-slate-300',
    bar: 'from-slate-600 to-slate-400',
  },
});

export function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'primary',
  visual,
  trailing,
  className,
}: {
  readonly label: string;
  readonly value: ReactNode;
  readonly hint?: ReactNode;
  readonly icon?: ComponentType<{ className?: string }>;
  readonly tone?: MetricTone;
  readonly visual?: ReactNode;
  readonly trailing?: ReactNode;
  readonly className?: string;
}) {
  const palette = TONE[tone];

  return (
    <article
      className={cn(
        'group relative overflow-hidden rounded-xl border border-white/8 bg-card/60 p-4 shadow-card backdrop-blur-sm transition-colors hover:border-white/14',
        className,
      )}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-70"
        style={{ background: `linear-gradient(90deg, transparent, ${palette.hex}, transparent)` }}
      />

      <div className="flex items-start justify-between gap-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
          {label}
        </p>
        {Icon === undefined ? null : (
          <span className={cn('grid size-7 place-items-center rounded-md border', palette.icon)}>
            <Icon className="size-3.5" />
          </span>
        )}
      </div>

      <div className="mt-2.5 flex items-end gap-2">
        <span className="stat-value text-[27px] font-semibold leading-none text-white">{value}</span>
        {trailing}
      </div>

      {hint === undefined ? null : (
        <p className="mt-1.5 text-[10px] leading-relaxed text-muted-foreground">{hint}</p>
      )}

      {visual === undefined ? null : <div className="mt-3">{visual}</div>}
    </article>
  );
}

export interface Segment {
  readonly key: string;
  readonly value: number;
  readonly hex: string;
  readonly label: string;
}

/** Proportional bar used where the split between states matters more than trend. */
export function SegmentBar({
  segments,
  height = 6,
  className,
}: {
  readonly segments: readonly Segment[];
  readonly height?: number;
  readonly className?: string;
}) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);

  return (
    <div
      className={cn('flex w-full overflow-hidden rounded-full bg-white/6', className)}
      style={{ height }}
      role="img"
      aria-label={segments.map((segment) => `${segment.label}: ${segment.value}`).join(', ')}
    >
      {total === 0 ? null : (
        <>
          {segments.map((segment) =>
            segment.value === 0 ? null : (
              <span
                key={segment.key}
                className="h-full first:rounded-l-full last:rounded-r-full"
                style={{
                  width: `${(segment.value / total) * 100}%`,
                  backgroundColor: segment.hex,
                  boxShadow: `0 0 12px -6px ${segment.hex}`,
                }}
                title={`${segment.label}: ${segment.value}`}
              />
            ),
          )}
        </>
      )}
    </div>
  );
}

/**
 * A value against a target. The marker is the target, the fill is the current
 * value, and both share one scale so "£497 against a £500 target" reads as a
 * near miss rather than an abstract percentage.
 */
export function TargetBar({
  value,
  target,
  formatValue,
  healthy,
}: {
  readonly value: number;
  readonly target: number;
  readonly formatValue: (value: number) => string;
  readonly healthy: boolean;
}) {
  const scale = Math.max(value, target) * 1.18;
  const marker = Math.min(100, (target / scale) * 100);
  const fill = Math.min(100, (value / scale) * 100);

  return (
    <div>
      <div className="relative h-1.5 w-full rounded-full bg-white/6">
        <div
          className={cn(
            'h-full rounded-full bg-gradient-to-r',
            healthy ? 'from-emerald-500 to-emerald-300' : 'from-amber-500 to-amber-300',
          )}
          style={{ width: `${fill}%` }}
        />
        <span
          aria-hidden
          className="absolute -top-1 h-3.5 w-px bg-white/60"
          style={{ left: `${marker}%` }}
        />
      </div>
      <div className="mt-1 flex items-center justify-between text-[8px] tabular-nums text-slate-600">
        <span>{formatValue(value)}</span>
        <span className="text-slate-500">target {formatValue(target)}</span>
      </div>
    </div>
  );
}
