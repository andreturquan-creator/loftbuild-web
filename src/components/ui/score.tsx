import { cn } from '@/lib/utils';
import { WARMTH_META } from '@/lib/presentation';
import type { LeadWarmth, ScoreBreakdown } from '@/lib/api/types';

/** Circular progress used for the AI warmth score. */
export function ScoreRing({
  score,
  warmth,
  size = 56,
  className,
}: {
  readonly score: number;
  readonly warmth: LeadWarmth;
  readonly size?: number;
  readonly className?: string;
}) {
  const stroke = 4;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const dash = (clamped / 100) * circumference;
  const meta = WARMTH_META[warmth];

  return (
    <div className={cn('relative shrink-0', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={meta.hex}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
          className="transition-[stroke-dasharray] duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-sm font-semibold tabular-nums text-white">{Math.round(clamped)}</span>
        <span className="text-[8px] font-medium uppercase tracking-[0.12em] text-slate-500">AI</span>
      </div>
    </div>
  );
}

/** Weighted rubric breakdown — shows how each factor earned its points. */
export function ScoreBreakdownBars({ breakdown }: { readonly breakdown: ScoreBreakdown }) {
  const rows = [
    { key: 'propertyType', label: 'Property type', ...breakdown.propertyType },
    { key: 'timeline', label: 'Timeline', ...breakdown.timeline },
    { key: 'budget', label: 'Budget', ...breakdown.budget },
  ] as const;

  return (
    <div className="space-y-3">
      {rows.map((row) => {
        const ratio = row.weight === 0 ? 0 : (row.points / row.weight) * 100;
        return (
          <div key={row.key} className="space-y-1">
            <div className="flex items-baseline justify-between text-[11px]">
              <span className="text-slate-400">{row.label}</span>
              <span className="tabular-nums text-slate-300">
                {row.points}
                <span className="text-slate-500"> / {row.weight} pts</span>
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/6">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary-deep to-primary-soft"
                style={{ width: `${Math.max(ratio, row.points > 0 ? 3 : 0)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
