import { cn } from '@/lib/utils';

type IconProps = { readonly className?: string };

const base = {
  className: 'od-icon',
  viewBox: '0 0 20 20',
  'aria-hidden': true,
  focusable: false,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

export function ArrowRight({ className }: IconProps) {
  return (
    <svg {...base} className={cn(base.className, className)}>
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}

export function ArrowDown({ className }: IconProps) {
  return (
    <svg {...base} className={cn(base.className, className)}>
      <path d="M10 4v12M5 11l5 5 5-5" />
    </svg>
  );
}

export function ChevronDown({ className }: IconProps) {
  return (
    <svg {...base} className={cn(base.className, className)}>
      <path d="M6 8l4 4 4-4" />
    </svg>
  );
}

export function Close({ className }: IconProps) {
  return (
    <svg {...base} className={cn(base.className, className)}>
      <path d="M5 5l10 10M15 5L5 15" />
    </svg>
  );
}

export function Play({ className }: IconProps) {
  return (
    <svg {...base} className={cn(base.className, className)}>
      <path d="M7 5l7 5-7 5V5z" />
    </svg>
  );
}

export function Mail({ className }: IconProps) {
  return (
    <svg {...base} strokeWidth={1.7} className={cn(base.className, className)}>
      <rect x="2.5" y="4.5" width="15" height="11" rx="2" />
      <path d="M3 6l7 5 7-5" />
    </svg>
  );
}

export function Clock({ className }: IconProps) {
  return (
    <svg {...base} strokeWidth={1.7} className={cn(base.className, className)}>
      <circle cx="10" cy="10" r="7" />
      <path d="M10 6v4l3 2" />
    </svg>
  );
}

export function Check({ className }: IconProps) {
  return (
    <svg {...base} strokeWidth={2} className={cn(base.className, className)}>
      <path d="M4 10.5l4 4 8-9" />
    </svg>
  );
}
