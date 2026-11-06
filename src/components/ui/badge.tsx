import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4 tracking-wide transition-colors [&_svg]:size-3',
  {
    variants: {
      variant: {
        default: 'border-white/12 bg-white/6 text-slate-200',
        primary: 'border-primary/30 bg-primary/14 text-primary-soft',
        outline: 'border-border-strong bg-transparent text-muted-foreground',
        secondary: 'border-transparent bg-secondary text-secondary-foreground',
        success: 'border-emerald-400/25 bg-emerald-400/12 text-emerald-300',
        warning: 'border-amber-400/25 bg-amber-400/12 text-amber-300',
        destructive: 'border-rose-400/25 bg-rose-400/12 text-rose-300',
        muted: 'border-white/8 bg-white/4 text-slate-400',
        hot: 'border-emerald-400/30 bg-emerald-400/12 text-emerald-300',
        warm: 'border-amber-400/30 bg-amber-400/12 text-amber-300',
        cool: 'border-slate-400/25 bg-slate-400/10 text-slate-300',
        cold: 'border-slate-500/25 bg-slate-500/10 text-slate-400',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.ComponentProps<'span'>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
