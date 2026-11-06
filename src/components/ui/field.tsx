import type { ReactNode } from 'react';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

export function Field({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
  className,
}: {
  readonly label: string;
  readonly htmlFor?: string;
  readonly error?: string;
  readonly hint?: string;
  readonly required?: boolean;
  readonly children: ReactNode;
  readonly className?: string;
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={htmlFor}>
          {label}
          {required === true ? <span className="ml-1 text-primary-soft">*</span> : null}
        </Label>
        {hint === undefined ? null : (
          <span className="text-[10px] text-slate-500">{hint}</span>
        )}
      </div>
      {children}
      {error === undefined ? null : (
        <p className="text-[11px] leading-tight text-rose-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function FormError({ message }: { readonly message: string | null | undefined }) {
  if (message === null || message === undefined || message.length === 0) {
    return null;
  }
  return (
    <div
      role="alert"
      className="rounded-md border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-[11px] leading-relaxed text-rose-200"
    >
      {message}
    </div>
  );
}
