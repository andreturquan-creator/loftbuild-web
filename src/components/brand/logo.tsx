import { cn } from '@/lib/utils';

/**
 * LoftBuild brand mark.
 *
 * A recreation of the logo glyph: a rounded blue stem merging into a circular
 * bowl, drawn on the obsidian background. Kept as inline SVG so it inherits the
 * brand gradient, stays crisp at every size and needs no network request.
 */
export function LogoMark({
  className,
  id = 'lb-logo',
}: {
  readonly className?: string;
  readonly id?: string;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      role="img"
      aria-label="LoftBuild mark"
      className={cn('text-primary', className)}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={id} x1="6" y1="4" x2="28" y2="29" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7B96FF" />
          <stop offset="0.55" stopColor="#4F75FF" />
          <stop offset="1" stopColor="#3357D9" />
        </linearGradient>
      </defs>
      <rect x="3.75" y="3" width="9.5" height="26" rx="4.75" fill={`url(#${id})`} />
      <circle cx="19.75" cy="20.25" r="8.75" fill={`url(#${id})`} />
    </svg>
  );
}

/** Mark + wordmark lockup used in the sidebar and on the sign-in screen. */
export function Logo({
  className,
  compact = false,
  markClassName,
}: {
  readonly className?: string;
  readonly compact?: boolean;
  readonly markClassName?: string;
}) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'relative grid size-9 shrink-0 place-items-center rounded-[10px] border border-white/10 bg-white/[0.045] shadow-[0_1px_0_rgba(255,255,255,0.08)_inset,0_12px_28px_-18px_rgba(79,117,255,0.9)]',
          markClassName,
        )}
      >
        <LogoMark className="size-[22px]" />
      </span>
      {compact ? null : (
        <span className="text-[15px] font-semibold leading-none tracking-[-0.02em] text-white">
          LoftBuild<span className="text-primary">.os</span>
        </span>
      )}
    </span>
  );
}
