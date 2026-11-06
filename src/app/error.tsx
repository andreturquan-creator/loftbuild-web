'use client';

import { TriangleAlert } from 'lucide-react';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

export default function ErrorBoundary({
  error,
  reset,
}: {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}) {
  useEffect(() => {
    // Surface the digest in the console; the gateway request id travels in the
    // problem document and is shown by the inline error states.
    console.error('Dashboard render failed', error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
      <span className="mb-5 grid size-12 place-items-center rounded-xl border border-rose-400/25 bg-rose-500/10 text-rose-300">
        <TriangleAlert className="size-5" />
      </span>
      <h1 className="text-lg font-semibold text-white">Something went wrong</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        The dashboard could not render this view. This is usually a transient gateway issue —
        retry, and if it persists quote reference{' '}
        <code className="rounded bg-white/5 px-1 py-0.5 font-mono text-[11px] text-slate-300">
          {error.digest ?? 'unknown'}
        </code>
        .
      </p>
      <div className="mt-6 flex gap-2">
        <Button onClick={reset}>Try again</Button>
        <Button variant="outline" asChild>
          <a href="/dashboard/leads">Back to pipeline</a>
        </Button>
      </div>
    </div>
  );
}
