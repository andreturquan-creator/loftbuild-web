import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all duration-150 disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-primary/45 focus-visible:ring-offset-2 focus-visible:ring-offset-background',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-[0_12px_34px_-16px_rgba(79,117,255,0.95)] hover:bg-primary-soft active:bg-primary-deep',
        secondary:
          'border border-white/10 bg-secondary text-secondary-foreground hover:border-white/16 hover:bg-surface-hover',
        outline:
          'border border-border-strong bg-transparent text-foreground hover:bg-white/5 hover:border-white/25',
        ghost: 'text-muted-foreground hover:bg-white/5 hover:text-foreground',
        soft: 'border border-primary/25 bg-primary/12 text-primary-soft hover:bg-primary/18',
        destructive:
          'bg-destructive text-destructive-foreground shadow-[0_12px_34px_-18px_rgba(244,63,94,0.9)] hover:bg-destructive/90',
        link: 'h-auto p-0 text-primary-soft underline-offset-4 hover:underline',
      },
      size: {
        sm: 'h-8 rounded-md px-3 text-xs',
        default: 'h-9 px-4',
        lg: 'h-11 rounded-lg px-5 text-[0.95rem]',
        icon: 'size-9',
        'icon-sm': 'size-7 rounded-md [&_svg]:size-3.5',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ComponentProps<'button'>,
    VariantProps<typeof buttonVariants> {
  readonly asChild?: boolean;
}

function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Component = asChild ? Slot : 'button';
  return (
    <Component
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Button, buttonVariants };
