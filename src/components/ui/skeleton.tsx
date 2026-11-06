import { cn } from '@/lib/utils';

function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      className={cn('shimmer rounded-md bg-white/5', className)}
      aria-hidden
      {...props}
    />
  );
}

export { Skeleton };
