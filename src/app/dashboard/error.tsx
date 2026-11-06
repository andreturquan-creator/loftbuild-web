'use client';

import { TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

/**
 * Segment boundary for authenticated views.
 *
 * The root boundary replaces the whole document; this one renders inside the
 * dashboard shell, so a failed page keeps the sidebar, tenant context and
 * navigation usable while offering a reset.
 */
export default function DashboardError({
  error,
  reset,
}: {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}) {
  useEffect(() => {
    console.error('Dashboard segment failed', error);
  }, [error]);

  return (
    <div className="glass-panel mx-auto mt-10 flex max-w-lg flex-col items-center rounded-xl p-8 text-center">
      <span className="mb-4 grid size-11 place-items-center rounded-xl border border-rose-400/25 bg-rose-500/10 text-rose-300">
        <TriangleAlert className="size-5" />
      </span>
      <h2 className="text-lg font-semibold text-white">This view could not render</h2>
      <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
        The gateway read may have failed mid-render. Retry the view; if it persists, quote reference{' '}
        <code className="rounded bg-white/5 px-1 py-0.5 font-mono text-[11px] text-slate-300">
          {error.digest ?? 'unknown'}
        </code>
        .
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <Button size="sm" onClick={reset}>
          Try again
        </Button>
        <Button size="sm" variant="outline" asChild>
          <Link href="/dashboard/leads">Back to the pipeline</Link>
        </Button>
      </div>
    </div>
  );
}
