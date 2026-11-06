import { NextResponse, type NextRequest } from 'next/server';
import { buildAuthorizationUrl, getOidcConfig } from '@/lib/auth/oidc';
import { createPkcePair, randomToken } from '@/lib/auth/pkce';
import { isDevAuth, safeNextPath } from '@/lib/auth/session';
import { OIDC_STATE_COOKIE, oidcStateCookieOptions, sealOidcState } from '@/lib/auth/token';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function loginError(request: NextRequest, code: string): NextResponse {
  const url = new URL('/login', request.url);
  url.searchParams.set('error', code);
  return NextResponse.redirect(url);
}

/** Starts the authorization-code flow (or the development handshake). */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const next = safeNextPath(request.nextUrl.searchParams.get('next'));

  if (isDevAuth()) {
    const devLogin = new URL('/api/auth/dev-login', request.url);
    devLogin.searchParams.set('next', next);
    return NextResponse.redirect(devLogin);
  }

  const config = getOidcConfig();
  if (config === null) {
    return loginError(request, 'oidc_not_configured');
  }

  try {
    const state = randomToken(24);
    const nonce = randomToken(24);
    const { verifier, challenge } = await createPkcePair();
    const authorizationUrl = await buildAuthorizationUrl({
      config,
      state,
      nonce,
      codeChallenge: challenge,
    });

    const response = NextResponse.redirect(authorizationUrl);
    response.cookies.set({
      name: OIDC_STATE_COOKIE,
      value: await sealOidcState({ state, verifier, next, nonce }),
      ...oidcStateCookieOptions(),
    });
    return response;
  } catch {
    return loginError(request, 'oidc_unavailable');
  }
}
