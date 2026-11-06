import { NextResponse, type NextRequest } from 'next/server';
import {
  exchangeAuthorizationCode,
  getOidcConfig,
  sessionFromTokens,
} from '@/lib/auth/oidc';
import { safeNextPath, setSessionCookie } from '@/lib/auth/session';
import {
  OIDC_STATE_COOKIE,
  oidcStateCookieOptions,
  unsealOidcState,
} from '@/lib/auth/token';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function fail(request: NextRequest, code: string): NextResponse {
  const url = new URL('/login', request.url);
  url.searchParams.set('error', code);
  const response = NextResponse.redirect(url);
  response.cookies.set({ ...oidcStateCookieOptions(), name: OIDC_STATE_COOKIE, value: '', maxAge: 0 });
  return response;
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const params = request.nextUrl.searchParams;
  const error = params.get('error');
  if (error !== null) {
    return fail(request, error === 'access_denied' ? 'access_denied' : 'oidc_rejected');
  }

  const code = params.get('code');
  const returnedState = params.get('state');
  const rawState = request.cookies.get(OIDC_STATE_COOKIE)?.value;
  const storedState = rawState === undefined ? null : await unsealOidcState(rawState);

  if (
    code === null ||
    returnedState === null ||
    storedState === null ||
    storedState.state !== returnedState ||
    storedState.nonce === undefined
  ) {
    return fail(request, 'invalid_state');
  }

  const config = getOidcConfig();
  if (config === null) {
    return fail(request, 'oidc_not_configured');
  }

  try {
    const tokens = await exchangeAuthorizationCode({
      config,
      code,
      codeVerifier: storedState.verifier,
    });
    const session = sessionFromTokens({ tokens, expectedNonce: storedState.nonce });
    if (session === null) {
      return fail(request, 'invalid_claims');
    }

    const response = NextResponse.redirect(
      new URL(safeNextPath(storedState.next), request.url),
    );
    await setSessionCookie(response, session);
    response.cookies.set({
      ...oidcStateCookieOptions(),
      name: OIDC_STATE_COOKIE,
      value: '',
      maxAge: 0,
    });
    return response;
  } catch {
    return fail(request, 'token_exchange_failed');
  }
}
