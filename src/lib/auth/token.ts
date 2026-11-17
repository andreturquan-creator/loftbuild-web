// Subpath imports keep the JWE/compression code out of the Edge middleware
// bundle; only HS256 sign/verify is reachable from the session cookie.
import { SignJWT } from 'jose/jwt/sign';
import { jwtVerify } from 'jose/jwt/verify';
import type { Role } from '@/lib/api/types';
import { isRole } from './permissions';

/**
 * Edge-safe session primitives.
 *
 * The session is a compact HS256 JWT stored in an httpOnly cookie. It contains
 * the identity claims the UI needs for rendering and the OIDC tokens used by the
 * server-side API client. Signing (rather than encrypting) is sufficient because
 * the cookie is httpOnly and never leaves the server except as an opaque token;
 * tokens are never rendered into HTML or exposed to browser JavaScript.
 *
 * This module deliberately has no `next/headers` import so the middleware can
 * verify a session on the Edge runtime.
 */

export const SESSION_COOKIE = 'lb_session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;
export const OIDC_STATE_COOKIE = 'lb_oidc';
export const OIDC_STATE_MAX_AGE_SECONDS = 60 * 10;

const SESSION_ISSUER = 'loftbuild-web';
const SESSION_AUDIENCE = 'loftbuild-web-session';
const DEV_SECRET = 'loftbuild-development-session-secret-change-me-before-production';

export type AuthProvider = 'dev' | 'oidc';

export interface SessionUser {
  readonly userId: string;
  readonly tenantId: string;
  readonly role: Role;
  readonly name: string;
  readonly email: string;
}

export interface Session {
  readonly user: SessionUser;
  readonly provider: AuthProvider;
  readonly accessToken?: string;
  readonly refreshToken?: string;
  /** Epoch milliseconds. */
  readonly expiresAt?: number;
}

export interface OidcState {
  readonly state: string;
  readonly verifier: string;
  readonly next: string;
  /**
   * Random value sent as the `nonce` authorization parameter. The IdP must echo
   * it inside the ID token; verifying it in the callback is what stops a
   * replayed authorization response from binding another subject's session.
   */
  readonly nonce?: string;
}

function isOidcState(value: unknown): value is OidcState {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.state === 'string' &&
    typeof record.verifier === 'string' &&
    typeof record.next === 'string' &&
    (record.nonce === undefined || typeof record.nonce === 'string')
  );
}

export function sessionSecret(): Uint8Array {
  const configured = process.env.AUTH_SECRET;
  if (configured !== undefined && configured.length >= 32) {
    return new TextEncoder().encode(configured);
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_SECRET must be at least 32 characters in production');
  }
  return new TextEncoder().encode(DEV_SECRET);
}

export async function sealSession(session: Session): Promise<string> {
  return new SignJWT({ session })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuer(SESSION_ISSUER)
    .setAudience(SESSION_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(sessionSecret());
}

export async function sealOidcState(state: OidcState): Promise<string> {
  return new SignJWT({ state })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuer(SESSION_ISSUER)
    .setAudience('loftbuild-web-oidc')
    .setIssuedAt()
    .setExpirationTime(`${OIDC_STATE_MAX_AGE_SECONDS}s`)
    .sign(sessionSecret());
}

export async function unsealOidcState(token: string): Promise<OidcState | null> {
  try {
    const { payload } = await jwtVerify(token, sessionSecret(), {
      issuer: SESSION_ISSUER,
      audience: 'loftbuild-web-oidc',
      algorithms: ['HS256'],
    });
    return isOidcState(payload.state) ? payload.state : null;
  } catch {
    return null;
  }
}

function isSessionUser(value: unknown): value is SessionUser {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const user = value as Record<string, unknown>;
  return (
    typeof user.userId === 'string' &&
    typeof user.tenantId === 'string' &&
    typeof user.name === 'string' &&
    typeof user.email === 'string' &&
    isRole(user.role)
  );
}

function isSession(value: unknown): value is Session {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const session = value as Record<string, unknown>;
  return (
    isSessionUser(session.user) &&
    (session.provider === 'dev' || session.provider === 'oidc') &&
    (session.accessToken === undefined || typeof session.accessToken === 'string') &&
    (session.refreshToken === undefined || typeof session.refreshToken === 'string') &&
    (session.expiresAt === undefined || typeof session.expiresAt === 'number')
  );
}

export async function unsealSession(token: string): Promise<Session | null> {
  try {
    const { payload } = await jwtVerify(token, sessionSecret(), {
      issuer: SESSION_ISSUER,
      audience: SESSION_AUDIENCE,
      algorithms: ['HS256'],
    });
    return isSession(payload.session) ? payload.session : null;
  } catch {
    return null;
  }
}

export function sessionCookieOptions(): {
  httpOnly: true;
  sameSite: 'lax';
  secure: boolean;
  path: '/';
  maxAge: number;
} {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export function oidcStateCookieOptions(): {
  httpOnly: true;
  sameSite: 'lax';
  secure: boolean;
  path: '/';
  maxAge: number;
} {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: OIDC_STATE_MAX_AGE_SECONDS,
  };
}

/* -------------------------------------------------------------------------- */
/* JWT claim decoding (unverified — the gateway is the verifier)              */
/* -------------------------------------------------------------------------- */

function base64UrlDecode(segment: string): string {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  if (typeof globalThis.atob === 'function') {
    return globalThis.atob(padded);
  }
  return Buffer.from(padded, 'base64').toString('utf8');
}

/**
 * Reads the payload of a JWT for display purposes only.
 *
 * The signature is intentionally not checked here: the token was just issued to
 * us by the IdP over TLS, and every privileged call re-verifies it at the API
 * gateway. Never use this to make an authorization decision on its own.
 */
export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(base64UrlDecode(parts[1] as string));
    return typeof parsed === 'object' && parsed !== null
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function readString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

const ROLE_RANK: Readonly<Record<Role, number>> = {
  platform_admin: 4,
  owner: 3,
  admin: 2,
  operator: 1,
};

function selectRole(claims: Record<string, unknown>): Role | undefined {
  const candidates: string[] = [];
  const single = readString(claims.role);
  if (single !== undefined) {
    candidates.push(single);
  }
  if (Array.isArray(claims.roles)) {
    for (const entry of claims.roles) {
      if (typeof entry === 'string') {
        candidates.push(entry);
      }
    }
  }

  let selected: Role | undefined;
  for (const candidate of candidates) {
    if (!isRole(candidate)) {
      continue;
    }
    if (selected === undefined || ROLE_RANK[candidate] > ROLE_RANK[selected]) {
      selected = candidate;
    }
  }
  return selected;
}

/** Projects OIDC claims onto the UI's session user, mirroring gateway rules. */
export function userFromClaims(claims: Record<string, unknown>): SessionUser | null {
  const userId = readString(claims.user_id) ?? readString(claims.sub);
  const tenantId = readString(claims.tenant_id) ?? readString(claims.tenantId);
  const role = selectRole(claims);

  if (userId === undefined || tenantId === undefined || role === undefined) {
    return null;
  }

  const email = readString(claims.email) ?? '';
  const name =
    readString(claims.name) ??
    readString(claims.preferred_username) ??
    (email.length > 0 ? email.split('@')[0] : undefined) ??
    'Operator';

  return { userId, tenantId, role, name, email };
}
