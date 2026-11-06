import * as React from 'react';
import { cn } from '@/lib/utils';

const fieldBase =
  'flex w-full rounded-md border border-input bg-black/25 px-3 text-sm text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] transition-colors placeholder:text-muted-foreground/60 focus-visible:border-primary/55 focus-visible:bg-black/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-rose-400/60 aria-invalid:ring-2 aria-invalid:ring-rose-400/15';

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(fieldBase, 'h-9 py-1.5', className)}
      {...props}
    />
  );
}

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(fieldBase, 'min-h-[92px] resize-y py-2.5 leading-relaxed', className)}
      {...props}
    />
  );
}

export { Input, Textarea };
