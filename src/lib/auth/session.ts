import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { NextResponse } from 'next/server';
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  sealSession,
  sessionCookieOptions,
  unsealSession,
  type AuthProvider,
  type Session,
  type SessionUser,
} from './token';

/**
 * Development principal.
 *
 * These identifiers match the gateway's own `AUTH_MODE=disabled` principal
 * (`00000000-0000-4000-8000-000000000000` / `…0001`) so a local dashboard talks
 * to the same tenant the API already uses.
 */
export const DEV_TENANT_ID = '00000000-0000-4000-8000-000000000000';
export const DEV_USER_ID = '00000000-0000-4000-8000-000000000001';

export type AuthMode = 'dev' | 'oidc';

export function getAuthMode(): AuthMode {
  const configured = process.env.AUTH_MODE?.toLowerCase();
  if (configured === 'dev') {
    return 'dev';
  }
  if (configured === 'oidc') {
    return 'oidc';
  }
  return process.env.NODE_ENV === 'production' ? 'oidc' : 'dev';
}

export function isDevAuth(): boolean {
  return getAuthMode() === 'dev';
}

export function developmentSession(): Session {
  return {
    provider: 'dev',
    user: {
      userId: DEV_USER_ID,
      tenantId: DEV_TENANT_ID,
      // The development identity is a platform operator so every surface,
      // including client provisioning, can be exercised locally. The gateway
      // ignores role checks for `AUTH_MODE=disabled` anyway.
      role: 'platform_admin',
      name: 'Alex Morgan',
      email: 'alex@loftbuild.os',
    },
  };
}

export function createSession(input: {
  readonly provider: AuthProvider;
  readonly user: SessionUser;
  readonly accessToken?: string;
  readonly refreshToken?: string;
  readonly expiresAt?: number;
}): Session {
  return {
    provider: input.provider,
    user: input.user,
    ...(input.accessToken === undefined ? {} : { accessToken: input.accessToken }),
    ...(input.refreshToken === undefined ? {} : { refreshToken: input.refreshToken }),
    ...(input.expiresAt === undefined ? {} : { expiresAt: input.expiresAt }),
  };
}

export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  if (raw === undefined || raw.length === 0) {
    return null;
  }
  return unsealSession(raw);
}

/** Returns a session or redirects to sign-in (and, when stale, to refresh). */
export async function requireSession(nextPath?: string): Promise<Session> {
  const session = await getSession();
  const next = nextPath ?? '/dashboard';

  if (session === null) {
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }

  const stale = session.expiresAt !== undefined && session.expiresAt < Date.now() + 20_000;
  if (
    session.provider === 'oidc' &&
    stale &&
    session.refreshToken !== undefined &&
    session.refreshToken.length > 0
  ) {
    redirect(`/api/auth/refresh?next=${encodeURIComponent(next)}`);
  }

  return session;
}

export async function setSessionCookie(response: NextResponse, session: Session): Promise<void> {
  response.cookies.set({
    name: SESSION_COOKIE,
    value: await sealSession(session),
    ...sessionCookieOptions(),
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set({
    name: SESSION_COOKIE,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

/** Only same-origin absolute paths are honoured, blocking open redirects. */
export function safeNextPath(value: string | null | undefined, fallback = '/dashboard'): string {
  if (value === null || value === undefined) {
    return fallback;
  }
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return fallback;
  }
  if (value.startsWith('/api/auth/')) {
    return fallback;
  }
  return value;
}
