import { PlugZap, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import type { ApiError } from '@/lib/api/http';

/**
 * Degraded read state for Server Components.
 *
 * A disabled module, a gateway outage or a 403 must not turn the whole page into
 * an error boundary. Show what failed, the stable error code and the request id
 * an operator can quote to support.
 */
export function DataErrorState({
  error,
  title = 'This data could not be loaded',
  description,
}: {
  readonly error: ApiError;
  readonly title?: string;
  readonly description?: string;
}) {
  return (
    <div className="glass-panel flex flex-col items-start gap-4 rounded-xl p-6">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg border border-amber-400/25 bg-amber-400/10 text-amber-300">
          {error.status >= 500 || error.status === 0 ? (
            <PlugZap className="size-4" />
          ) : (
            <TriangleAlert className="size-4" />
          )}
        </span>
        <div>
          <h3 className="text-sm font-semibold text-white">{title}</h3>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">
            {description ?? error.problem.detail}
          </p>
        </div>
      </div>

      <dl className="grid w-full max-w-lg grid-cols-2 gap-2 text-[11px]">
        <div className="rounded-md border border-white/8 bg-black/25 px-3 py-2">
          <dt className="text-[9px] uppercase tracking-[0.1em] text-slate-500">Error code</dt>
          <dd className="mt-0.5 font-mono text-slate-300">{error.code}</dd>
        </div>
        <div className="rounded-md border border-white/8 bg-black/25 px-3 py-2">
          <dt className="text-[9px] uppercase tracking-[0.1em] text-slate-500">Request id</dt>
          <dd className="mt-0.5 truncate font-mono text-slate-300">{error.requestId || '—'}</dd>
        </div>
      </dl>

      <div className="flex gap-2">
        <Button asChild size="sm">
          <Link href="/dashboard/leads">Retry</Link>
        </Button>
        <Button asChild size="sm" variant="outline">
          <Link href="/dashboard/discovery">Check integrations</Link>
        </Button>
      </div>
    </div>
  );
}
