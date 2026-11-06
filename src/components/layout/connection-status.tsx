'use client';

import { cn } from '@/lib/utils';
import { useGatewayHealth } from '@/hooks/use-gateway-health';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

const STATUS_CONFIG = {
  online: { label: 'API online', dot: 'bg-emerald-400', text: 'text-emerald-300', pulse: true },
  degraded: { label: 'API degraded', dot: 'bg-amber-400', text: 'text-amber-300', pulse: false },
  offline: { label: 'API offline', dot: 'bg-rose-400', text: 'text-rose-300', pulse: false },
} as const;

export function ConnectionStatus({ compact = false }: { readonly compact?: boolean }) {
  const { data, isPending } = useGatewayHealth();
  const status = isPending ? 'degraded' : (data?.status ?? 'offline');
  const config = STATUS_CONFIG[status];

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className={cn(
            'flex items-center gap-2 rounded-full border border-white/8 bg-white/[0.025] px-2.5 py-1.5 text-[11px] transition-colors hover:border-white/14',
            config.text,
          )}
          aria-label={config.label}
        >
          <span className="relative flex size-2">
            <span
              className={cn(
                'absolute inline-flex size-2 rounded-full opacity-70',
                config.dot,
                config.pulse && 'animate-pulse-dot',
              )}
            />
            <span className={cn('relative inline-flex size-2 rounded-full', config.dot)} />
          </span>
          {compact ? null : <span className="hidden font-medium sm:inline">{config.label}</span>}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" align="end">
        <p className="font-medium text-white">{config.label}</p>
        <p className="text-slate-400">
          {status === 'offline'
            ? 'No response from /health/live'
            : `${data?.latencyMs ?? 0} ms round-trip${data?.version === undefined ? '' : ` · v${data.version}`}`}
        </p>
        <p className="mt-0.5 text-[10px] text-slate-500">Gateway {process.env.NEXT_PUBLIC_API_LABEL ?? '/api/v1'}</p>
      </TooltipContent>
    </Tooltip>
  );
}
