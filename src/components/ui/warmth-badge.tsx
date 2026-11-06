import type { LeadWarmth } from '@/lib/api/types';
import { WARMTH_META } from '@/lib/presentation';
import { cn } from '@/lib/utils';

const SIZES = {
  xs: 'h-5 gap-1 px-1.5 text-[9px] [&_svg]:size-2.5',
  sm: 'h-6 gap-1 px-2 text-[10px] [&_svg]:size-3',
  md: 'h-7 gap-1.5 px-2.5 text-[11px] [&_svg]:size-3.5',
} as const;

/**
 * The warmth score is the single most important triage signal on the board,
 * so it is never rendered as a coloured dot alone. The flame / sun / snowflake
 * shape carries the meaning without relying on colour, which matters on a
 * sunlit phone screen at the side of a job.
 */
export function WarmthBadge({
  warmth,
  score,
  size = 'sm',
  className,
}: {
  readonly warmth: LeadWarmth;
  readonly score?: number | null;
  readonly size?: keyof typeof SIZES;
  readonly className?: string;
}) {
  const meta = WARMTH_META[warmth];
  const Icon = meta.icon;

  return (
    <span
      data-warmth={warmth}
      title={`${meta.label} · ${meta.description}`}
      className={cn(
        'inline-flex shrink-0 items-center whitespace-nowrap rounded-full border font-semibold uppercase tracking-[0.08em]',
        SIZES[size],
        className,
      )}
      style={{
        color: meta.hex,
        borderColor: `color-mix(in srgb, ${meta.hex} 34%, transparent)`,
        backgroundColor: `color-mix(in srgb, ${meta.hex} 13%, transparent)`,
        boxShadow: warmth === 'hot' ? `0 0 20px -10px ${meta.hex}` : undefined,
      }}
    >
      <Icon aria-hidden strokeWidth={2.4} />
      <span>{meta.label}</span>
      {score === undefined || score === null ? null : (
        <span
          className="pl-1 font-mono text-[0.92em] font-semibold tabular-nums opacity-90"
          style={{ borderLeft: `1px solid color-mix(in srgb, ${meta.hex} 32%, transparent)` }}
        >
          {Math.round(score)}
        </span>
      )}
    </span>
  );
}
