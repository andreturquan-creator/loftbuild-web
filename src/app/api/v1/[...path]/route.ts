import { NextResponse, type NextRequest } from 'next/server';
import { getOidcConfig, refreshTokens } from '@/lib/auth/oidc';
import {
  createSession,
  getSession,
  setSessionCookie,
} from '@/lib/auth/session';
import type { Session } from '@/lib/auth/token';
import { getApiBaseUrl } from '@/lib/api/server';

/**
 * Same-origin API proxy.
 *
 * The browser never sees an OIDC token. Every `/api/v1/*` call is forwarded to
 * the gateway with the bearer from the sealed session cookie; a 401 triggers one
 * refresh and one retry, then the rotated session is written back on the same
 * response. CORS is therefore never needed for the dashboard, and the gateway's
 * own rate-limit / RBAC behaviour is preserved byte-for-byte.
 */

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const FORWARDED_REQUEST_HEADERS = [
  'accept',
  'content-type',
  'idempotency-key',
  'x-request-id',
] as const;

const FORWARDED_RESPONSE_HEADERS = [
  'content-type',
  'www-authenticate',
  'retry-after',
  'x-request-id',
] as const;

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'] as const;

function problemResponse(status: number, code: string, detail: string): NextResponse {
  return NextResponse.json(
    {
      type: 'about:blank',
      title: status === 401 ? 'Unauthorized' : status === 503 ? 'Service Unavailable' : 'Proxy error',
      status,
      detail,
      instance: '',
      code,
      requestId: '',
    },
    { status, headers: { 'content-type': 'application/problem+json', 'cache-control': 'no-store' } },
  );
}

function isExpiring(session: Session): boolean {
  return session.expiresAt !== undefined && session.expiresAt < Date.now() + 30_000;
}

async function rotateSession(session: Session): Promise<Session | null> {
  const config = getOidcConfig();
  if (config === null || session.refreshToken === undefined || session.refreshToken.length === 0) {
    return null;
  }

  try {
    const tokens = await refreshTokens({ config, refreshToken: session.refreshToken });
    const next = createSession({
      provider: 'oidc',
      user: session.user,
      ...(tokens.accessToken === undefined ? {} : { accessToken: tokens.accessToken }),
      ...(session.refreshToken === undefined ? {} : { refreshToken: session.refreshToken }),
      ...(tokens.refreshToken === undefined ? {} : { refreshToken: tokens.refreshToken }),
      ...(tokens.expiresIn === undefined ? {} : { expiresAt: Date.now() + tokens.expiresIn * 1000 }),
    });
    return next;
  } catch {
    return null;
  }
}

async function handle(request: NextRequest, context: { params: Promise<{ path: string[] }> }): Promise<NextResponse> {
  const method = request.method.toUpperCase();
  if (!(METHODS as readonly string[]).includes(method)) {
    return problemResponse(405, 'METHOD_NOT_ALLOWED', `The ${method} method is not proxied`);
  }

  const session = await getSession();
  if (session === null) {
    return problemResponse(401, 'UNAUTHORIZED', 'Sign in to call the LoftBuild.os API');
  }

  const { path } = await context.params;
  if (path.some((segment) => segment === '..' || segment.includes('/') || segment.includes('\\'))) {
    return problemResponse(400, 'INVALID_PATH', 'The requested API path is not valid');
  }

  const target = `${getApiBaseUrl()}/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`;

  let activeSession = session;
  if (session.provider === 'oidc' && session.accessToken !== undefined && isExpiring(session)) {
    const rotated = await rotateSession(session);
    if (rotated !== null) {
      activeSession = rotated;
    }
  }

  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value !== null) {
      headers.set(name, value);
    }
  }
  headers.set('accept', 'application/json, application/problem+json');
  if (activeSession.accessToken !== undefined) {
    headers.set('authorization', `Bearer ${activeSession.accessToken}`);
  }

  const hasBody = method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS';
  const body = hasBody ? await request.arrayBuffer() : undefined;

  const send = async (current: Session): Promise<Response> => {
    const attemptHeaders = new Headers(headers);
    if (current.accessToken !== undefined) {
      attemptHeaders.set('authorization', `Bearer ${current.accessToken}`);
    } else {
      attemptHeaders.delete('authorization');
    }

    return fetch(target, {
      method,
      headers: attemptHeaders,
      body: body === undefined || body.byteLength === 0 ? undefined : body,
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(25_000),
    });
  };

  let upstream: Response;
  try {
    upstream = await send(activeSession);
  } catch {
    return problemResponse(503, 'GATEWAY_UNREACHABLE', 'The LoftBuild.os API gateway is unreachable');
  }

  if (upstream.status === 401 && activeSession.provider === 'oidc') {
    const rotated = await rotateSession(activeSession);
    if (rotated !== null) {
      activeSession = rotated;
      try {
        upstream = await send(activeSession);
      } catch {
        return problemResponse(503, 'GATEWAY_UNREACHABLE', 'The LoftBuild.os API gateway is unreachable');
      }
    }
  }

  const responseHeaders = new Headers({ 'cache-control': 'no-store' });
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value !== null) {
      responseHeaders.set(name, value);
    }
  }

  const responseBody =
    upstream.status === 204 || upstream.status === 304 ? null : await upstream.arrayBuffer();

  const response = new NextResponse(responseBody, {
    status: upstream.status,
    headers: responseHeaders,
  });

  if (activeSession !== session) {
    await setSessionCookie(response, activeSession);
  }

  return response;
}

export function GET(request: NextRequest, context: { params: Promise<{ path: string[] }> }): Promise<NextResponse> {
  return handle(request, context);
}

export function POST(request: NextRequest, context: { params: Promise<{ path: string[] }> }): Promise<NextResponse> {
  return handle(request, context);
}

export function PUT(request: NextRequest, context: { params: Promise<{ path: string[] }> }): Promise<NextResponse> {
  return handle(request, context);
}

export function PATCH(request: NextRequest, context: { params: Promise<{ path: string[] }> }): Promise<NextResponse> {
  return handle(request, context);
}

export function DELETE(request: NextRequest, context: { params: Promise<{ path: string[] }> }): Promise<NextResponse> {
  return handle(request, context);
}

export function OPTIONS(request: NextRequest, context: { params: Promise<{ path: string[] }> }): Promise<NextResponse> {
  return handle(request, context);
}
