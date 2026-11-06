import { cn } from '@/lib/utils';

interface BarDatum {
  readonly label: string;
  readonly value: number;
  readonly hint?: string;
}

/**
 * Horizontal bar list — used where a time series is not available and the
 * comparison between campaigns matters more than trend shape.
 */
export function BarList({
  data,
  formatValue,
  emptyLabel = 'No data yet',
  className,
}: {
  readonly data: readonly BarDatum[];
  readonly formatValue: (value: number) => string;
  readonly emptyLabel?: string;
  readonly className?: string;
}) {
  const max = Math.max(...data.map((datum) => datum.value), 1);

  if (data.length === 0) {
    return <p className="text-xs text-muted-foreground">{emptyLabel}</p>;
  }

  return (
    <ul className={cn('space-y-3', className)}>
      {data.map((datum) => (
        <li key={datum.label} className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-3 text-xs">
            <span className="truncate text-slate-300">{datum.label}</span>
            <span className="shrink-0 font-medium tabular-nums text-white">{formatValue(datum.value)}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/6">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary-deep via-primary to-primary-soft"
              style={{ width: `${Math.max((datum.value / max) * 100, datum.value > 0 ? 3 : 0)}%` }}
            />
          </div>
          {datum.hint === undefined ? null : (
            <p className="text-[10px] text-slate-500">{datum.hint}</p>
          )}
        </li>
      ))}
    </ul>
  );
}

interface FunnelDatum {
  readonly label: string;
  readonly value: number;
}

/** Impression → click → lead funnel, normalised to the first stage. */
export function FunnelBars({ data }: { readonly data: readonly FunnelDatum[] }) {
  const top = Math.max(data[0]?.value ?? 0, 1);

  return (
    <div className="space-y-3">
      {data.map((datum, index) => {
        const ratio = (datum.value / top) * 100;
        return (
          <div key={datum.label} className="space-y-1.5">
            <div className="flex items-baseline justify-between text-xs">
              <span className="text-slate-400">{datum.label}</span>
              <span className="tabular-nums text-white">
                {datum.value.toLocaleString('en-GB')}
                <span className="ml-1.5 text-[10px] text-slate-500">
                  {ratio > 0 && ratio < 0.1 ? '<0.1' : ratio.toFixed(ratio < 10 ? 1 : 0)}%
                </span>
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/6">
              <div
                className={cn(
                  'h-full rounded-full',
                  index === 0
                    ? 'bg-gradient-to-r from-primary-deep to-primary'
                    : index === 1
                      ? 'bg-gradient-to-r from-primary/70 to-primary-soft'
                      : 'bg-gradient-to-r from-emerald-500/60 to-emerald-400',
                )}
                style={{ width: `${Math.max(ratio, datum.value > 0 ? 2 : 0)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
