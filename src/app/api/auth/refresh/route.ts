import { NextResponse, type NextRequest } from 'next/server';
import { getOidcConfig, refreshTokens, sessionFromTokens } from '@/lib/auth/oidc';
import {
  clearSessionCookie,
  getSession,
  safeNextPath,
  setSessionCookie,
} from '@/lib/auth/session';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Silent refresh used when a Server Component notices a token near expiry.
 * RSC renders cannot mutate cookies, so they redirect here and this handler
 * rotates the session before sending the user back to the page they asked for.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const next = safeNextPath(request.nextUrl.searchParams.get('next'));
  const session = await getSession();

  if (session === null) {
    const login = new URL('/login', request.url);
    login.searchParams.set('next', next);
    return NextResponse.redirect(login);
  }

  if (session.provider === 'dev' || session.refreshToken === undefined) {
    return NextResponse.redirect(new URL(next, request.url));
  }

  const config = getOidcConfig();
  if (config === null) {
    return NextResponse.redirect(new URL(next, request.url));
  }

  try {
    const tokens = await refreshTokens({ config, refreshToken: session.refreshToken });
    const rotated = sessionFromTokens({
      tokens,
      fallbackUser: session.user,
      previousRefreshToken: session.refreshToken,
    });
    if (rotated === null) {
      throw new Error('The refreshed token set carried no usable claims');
    }

    const response = NextResponse.redirect(new URL(next, request.url));
    await setSessionCookie(response, rotated);
    return response;
  } catch {
    const expired = new URL('/login', request.url);
    expired.searchParams.set('expired', '1');
    expired.searchParams.set('next', next);
    const response = NextResponse.redirect(expired);
    clearSessionCookie(response);
    return response;
  }
}
