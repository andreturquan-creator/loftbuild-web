import { NextResponse } from 'next/server';

/**
 * Gateway connectivity probe.
 *
 * Uses the public `/health/live` endpoint — not `/api/v1` — so the sidebar can
 * distinguish "gateway down" from "session expired". Results are not cached:
 * the indicator is meant to reflect the present, not the last minute.
 */
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(): Promise<NextResponse> {
  const origin = (process.env.API_BASE_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
  const startedAt = Date.now();

  try {
    const response = await fetch(`${origin}/health/live`, {
      headers: { accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(4_000),
    });

    const latencyMs = Date.now() - startedAt;

    if (!response.ok) {
      return NextResponse.json(
        { status: 'degraded', latencyMs, httpStatus: response.status },
        { headers: { 'cache-control': 'no-store' } },
      );
    }

    const body: unknown = await response.json().catch(() => null);
    const version =
      typeof body === 'object' && body !== null && typeof (body as Record<string, unknown>).version === 'string'
        ? ((body as Record<string, unknown>).version as string)
        : undefined;

    return NextResponse.json(
      {
        status: 'online',
        latencyMs,
        httpStatus: response.status,
        ...(version === undefined ? {} : { version }),
      },
      { headers: { 'cache-control': 'no-store' } },
    );
  } catch {
    return NextResponse.json(
      { status: 'offline', latencyMs: Date.now() - startedAt },
      { headers: { 'cache-control': 'no-store' } },
    );
  }
}


