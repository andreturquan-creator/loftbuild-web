'use client';

import { useQuery } from '@tanstack/react-query';
import { queryKeys } from './queries';

export type GatewayStatus = 'online' | 'degraded' | 'offline';

export interface GatewayHealth {
  readonly status: GatewayStatus;
  readonly latencyMs: number;
  readonly httpStatus?: number;
  readonly version?: string;
}

async function fetchGatewayHealth(): Promise<GatewayHealth> {
  try {
    const response = await fetch('/api/status', { cache: 'no-store' });
    if (!response.ok) {
      return { status: 'offline', latencyMs: 0 };
    }
    const body: unknown = await response.json();
    if (typeof body !== 'object' || body === null) {
      return { status: 'offline', latencyMs: 0 };
    }
    const record = body as Record<string, unknown>;
    const status = record.status;
    return {
      status: status === 'online' || status === 'degraded' ? status : 'offline',
      latencyMs: typeof record.latencyMs === 'number' ? record.latencyMs : 0,
      ...(typeof record.httpStatus === 'number' ? { httpStatus: record.httpStatus } : {}),
      ...(typeof record.version === 'string' ? { version: record.version } : {}),
    };
  } catch {
    return { status: 'offline', latencyMs: 0 };
  }
}

/** Polls the gateway liveness probe so the shell can show real connectivity. */
export function useGatewayHealth() {
  return useQuery({
    queryKey: queryKeys.gateway,
    queryFn: fetchGatewayHealth,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
    retry: false,
    staleTime: 15_000,
  });
}
