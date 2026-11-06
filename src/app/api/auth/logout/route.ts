import { NextResponse, type NextRequest } from 'next/server';
import { clearSessionCookie } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const login = new URL('/login', request.url);
  const next = request.nextUrl.searchParams.get('next');
  if (next !== null && next.startsWith('/') && !next.startsWith('//')) {
    login.searchParams.set('next', next);
  }

  const response = NextResponse.redirect(login);
  clearSessionCookie(response);
  return response;
}
