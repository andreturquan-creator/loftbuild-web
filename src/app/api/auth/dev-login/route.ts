import { NextResponse, type NextRequest } from 'next/server';
import {
  developmentSession,
  isDevAuth,
  safeNextPath,
  setSessionCookie,
} from '@/lib/auth/session';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Development sign-in.
 *
 * Never available when AUTH_MODE=oidc, so a production deployment cannot be
 * entered without a real identity. The minted principal matches the gateway's
 * own `AUTH_MODE=disabled` principal.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  if (!isDevAuth()) {
    return NextResponse.json(
      {
        type: 'about:blank',
        title: 'Forbidden',
        status: 403,
        detail: 'Development sign-in is disabled while AUTH_MODE=oidc',
        instance: '',
        code: 'DEV_LOGIN_DISABLED',
        requestId: '',
      },
      { status: 403, headers: { 'content-type': 'application/problem+json' } },
    );
  }

  const next = safeNextPath(request.nextUrl.searchParams.get('next'));
  const response = NextResponse.redirect(new URL(next, request.url));
  await setSessionCookie(response, developmentSession());
  return response;
}
