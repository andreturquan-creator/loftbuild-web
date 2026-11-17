import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, unsealSession } from '@/lib/auth/token';

/**
 * Edge gate for the dashboard.
 *
 * Verifies the sealed session before any authenticated page renders. The cookie
 * is httpOnly and signed with HS256, so this is a real integrity check rather
 * than a "cookie exists" smoke test. API routes are excluded: the BFF proxy
 * performs its own check and must be reachable to refresh an expired session.
 */
export async function middleware(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;
  const raw = request.cookies.get(SESSION_COOKIE)?.value;
  const session = raw === undefined ? null : await unsealSession(raw);

  if (pathname === '/login') {
    if (session !== null) {
      const next = safeNext(request.nextUrl.searchParams.get('next'));
      return NextResponse.redirect(new URL(next, request.url));
    }
    return NextResponse.next();
  }

  if (session === null) {
    const login = new URL('/login', request.url);
    login.searchParams.set('next', `${pathname}${search}`);
    if (raw !== undefined) {
      login.searchParams.set('expired', '1');
    }
    return NextResponse.redirect(login);
  }

  // Expose the requested path to Server Components so an expiring session can
  // be refreshed back to the page the user actually asked for.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-loftbuild-path', `${pathname}${search}`);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

function safeNext(value: string | null): string {
  if (value === null || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return '/dashboard';
  }
  return value;
}

export const config = {
  // `/enquire` is the public homeowner funnel: it must work without a session.
  matcher: [
    '/((?!api|enquire|_next/static|_next/image|favicon.ico|brand/|robots.txt).*)',
  ],
};
