import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function gatewayBaseUrl(): string {
  const origin = (process.env.API_BASE_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
  const prefix = process.env.API_PREFIX ?? '/api/v1';
  return `${origin}${prefix.startsWith('/') ? prefix : `/${prefix}`}`;
}

function problem(status: number, code: string, detail: string): NextResponse {
  return NextResponse.json(
    {
      type: 'about:blank',
      title: status >= 500 ? 'Service Unavailable' : 'Invalid enquiry',
      status,
      detail,
      instance: '',
      code,
      requestId: '',
    },
    {
      status,
      headers: { 'content-type': 'application/problem+json', 'cache-control': 'no-store' },
    },
  );
}

/**
 * Public homeowner enquiry proxy.
 *
 * The marketing site is served without a session, so this handler forwards the
 * submission to the gateway's public intake endpoint. The tenant slug is
 * deployment configuration and is injected server-side: the browser cannot
 * choose which client receives the enquiry. The raw client IP is forwarded so
 * the gateway's per-IP limiter still works behind this proxy.
 */
export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return problem(400, 'MALFORMED_JSON', 'The enquiry could not be read');
  }

  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return problem(400, 'INVALID_ENQUIRY', 'The enquiry must be an object');
  }

  const tenant = process.env.PUBLIC_INTAKE_TENANT_SLUG ?? 'acme-lofts';
  const idempotencyKey = request.headers.get('idempotency-key') ?? randomUUID();
  const forwardedFor = request.headers.get('x-forwarded-for');

  let upstream: Response;
  try {
    upstream = await fetch(`${gatewayBaseUrl()}/discovery/public/leads`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json',
        'idempotency-key': idempotencyKey,
        ...(forwardedFor === null ? {} : { 'x-forwarded-for': forwardedFor }),
        ...(request.headers.get('user-agent') === null
          ? {}
          : { 'user-agent': request.headers.get('user-agent') as string }),
      },
      body: JSON.stringify({ ...body, tenant }),
      cache: 'no-store',
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    return problem(503, 'GATEWAY_UNREACHABLE', 'The enquiry service is temporarily unavailable');
  }

  const payload: unknown = await upstream.json().catch(() => null);
  return NextResponse.json(payload ?? { detail: 'Unexpected gateway response' }, {
    status: upstream.status,
    headers: { 'cache-control': 'no-store' },
  });
}
