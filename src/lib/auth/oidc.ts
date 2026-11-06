import { decodeJwtPayload, userFromClaims, type Session, type SessionUser } from './token';

/**
 * Minimal OIDC authorization-code client (PKCE, confidential or public client).
 *
 * Discovery is cached in-module for ten minutes. Failure to discover is fatal
 * for the sign-in attempt but never leaks the client secret or verifier into
 * logs.
 */

export interface OidcConfig {
  readonly issuer: string;
  readonly clientId: string;
  readonly clientSecret?: string;
  readonly redirectUri: string;
  readonly scope: string;
}

export interface OidcMetadata {
  readonly authorizationEndpoint: string;
  readonly tokenEndpoint: string;
  readonly endSessionEndpoint?: string;
}

interface TokenResponse {
  readonly access_token?: unknown;
  readonly refresh_token?: unknown;
  readonly id_token?: unknown;
  readonly expires_in?: unknown;
  readonly token_type?: unknown;
}

const DISCOVERY_TTL_MS = 10 * 60 * 1000;
const metadataCache = new Map<string, { value: OidcMetadata; expiresAt: number }>();

function readString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

export function getOidcConfig(): OidcConfig | null {
  const issuer = process.env.OIDC_ISSUER;
  const clientId = process.env.OIDC_CLIENT_ID;
  if (issuer === undefined || issuer.length === 0 || clientId === undefined || clientId.length === 0) {
    return null;
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:4000';
  const clientSecret = process.env.OIDC_CLIENT_SECRET;

  return {
    issuer: issuer.replace(/\/$/, ''),
    clientId,
    redirectUri: process.env.OIDC_REDIRECT_URI ?? `${appUrl}/api/auth/callback`,
    scope: process.env.OIDC_SCOPE ?? 'openid profile email',
    ...(clientSecret === undefined || clientSecret.length === 0 ? {} : { clientSecret }),
  };
}

export async function getOidcMetadata(config: OidcConfig): Promise<OidcMetadata> {
  const cached = metadataCache.get(config.issuer);
  if (cached !== undefined && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const explicitAuthorization = process.env.OIDC_AUTHORIZATION_ENDPOINT;
  const explicitToken = process.env.OIDC_TOKEN_ENDPOINT;
  if (explicitAuthorization !== undefined && explicitToken !== undefined) {
    const value: OidcMetadata = {
      authorizationEndpoint: explicitAuthorization,
      tokenEndpoint: explicitToken,
    };
    metadataCache.set(config.issuer, { value, expiresAt: Date.now() + DISCOVERY_TTL_MS });
    return value;
  }

  const response = await fetch(`${config.issuer}/.well-known/openid-configuration`, {
    headers: { accept: 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(8_000),
  });

  if (!response.ok) {
    throw new Error(`OIDC discovery failed with ${response.status}`);
  }

  const document: unknown = await response.json();
  if (typeof document !== 'object' || document === null) {
    throw new Error('OIDC discovery document is not an object');
  }

  const authorizationEndpoint = readString(
    (document as Record<string, unknown>).authorization_endpoint,
  );
  const tokenEndpoint = readString((document as Record<string, unknown>).token_endpoint);
  const endSessionEndpoint = readString(
    (document as Record<string, unknown>).end_session_endpoint,
  );

  if (authorizationEndpoint === undefined || tokenEndpoint === undefined) {
    throw new Error('OIDC discovery document is missing required endpoints');
  }

  const value: OidcMetadata = {
    authorizationEndpoint,
    tokenEndpoint,
    ...(endSessionEndpoint === undefined ? {} : { endSessionEndpoint }),
  };
  metadataCache.set(config.issuer, { value, expiresAt: Date.now() + DISCOVERY_TTL_MS });
  return value;
}

export async function buildAuthorizationUrl(input: {
  readonly config: OidcConfig;
  readonly state: string;
  readonly codeChallenge: string;
  readonly nonce: string;
}): Promise<string> {
  const metadata = await getOidcMetadata(input.config);
  const url = new URL(metadata.authorizationEndpoint);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', input.config.clientId);
  url.searchParams.set('redirect_uri', input.config.redirectUri);
  url.searchParams.set('scope', input.config.scope);
  url.searchParams.set('state', input.state);
  url.searchParams.set('nonce', input.nonce);
  url.searchParams.set('code_challenge', input.codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  return url.toString();
}

async function postTokenRequest(
  tokenEndpoint: string,
  params: URLSearchParams,
): Promise<TokenResponse> {
  const response = await fetch(tokenEndpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      accept: 'application/json',
    },
    body: params,
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  });

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const description =
      typeof payload === 'object' && payload !== null
        ? readString((payload as Record<string, unknown>).error_description) ??
          readString((payload as Record<string, unknown>).error)
        : undefined;
    throw new Error(description ?? `Token endpoint returned ${response.status}`);
  }

  if (typeof payload !== 'object' || payload === null) {
    throw new Error('Token endpoint returned a non-object response');
  }
  return payload as TokenResponse;
}

function grantParams(config: OidcConfig): URLSearchParams {
  const params = new URLSearchParams({
    client_id: config.clientId,
  });
  if (config.clientSecret !== undefined) {
    params.set('client_secret', config.clientSecret);
  }
  return params;
}

export interface TokenSet {
  readonly accessToken?: string;
  readonly refreshToken?: string;
  readonly idToken?: string;
  readonly expiresIn?: number;
}

function toTokenSet(response: TokenResponse): TokenSet {
  const accessToken = readString(response.access_token);
  const refreshToken = readString(response.refresh_token);
  const idToken = readString(response.id_token);
  const expiresIn = typeof response.expires_in === 'number' ? response.expires_in : undefined;

  if (accessToken === undefined) {
    throw new Error('Token endpoint did not return an access token');
  }

  return {
    accessToken,
    ...(refreshToken === undefined ? {} : { refreshToken }),
    ...(idToken === undefined ? {} : { idToken }),
    ...(expiresIn === undefined ? {} : { expiresIn }),
  };
}

export async function exchangeAuthorizationCode(input: {
  readonly config: OidcConfig;
  readonly code: string;
  readonly codeVerifier: string;
}): Promise<TokenSet> {
  const metadata = await getOidcMetadata(input.config);
  const params = grantParams(input.config);
  params.set('grant_type', 'authorization_code');
  params.set('code', input.code);
  params.set('redirect_uri', input.config.redirectUri);
  params.set('code_verifier', input.codeVerifier);

  return toTokenSet(await postTokenRequest(metadata.tokenEndpoint, params));
}

export async function refreshTokens(input: {
  readonly config: OidcConfig;
  readonly refreshToken: string;
}): Promise<TokenSet> {
  const metadata = await getOidcMetadata(input.config);
  const params = grantParams(input.config);
  params.set('grant_type', 'refresh_token');
  params.set('refresh_token', input.refreshToken);

  return toTokenSet(await postTokenRequest(metadata.tokenEndpoint, params));
}

/**
 * Builds the UI session from a token set. The ID token is the preferred claim
 * source; access tokens work too because the gateway accepts the same claims.
 *
 * When `expectedNonce` is supplied the ID token must echo it. A nonce cannot be
 * proven from an access token, so an ID token is then mandatory: without this
 * check a captured authorization response could be replayed against a different
 * browser session.
 */
export function sessionFromTokens(input: {
  readonly tokens: TokenSet;
  readonly fallbackUser?: SessionUser;
  readonly previousRefreshToken?: string;
  readonly expectedNonce?: string;
}): Session | null {
  if (input.expectedNonce !== undefined) {
    const idClaims = input.tokens.idToken === undefined ? null : decodeJwtPayload(input.tokens.idToken);
    if (idClaims === null || idClaims.nonce !== input.expectedNonce) {
      return null;
    }
  }

  const claimsSource = input.tokens.idToken ?? input.tokens.accessToken;
  const claims = claimsSource === undefined ? null : decodeJwtPayload(claimsSource);
  const user = claims === null ? null : userFromClaims(claims);
  const resolvedUser = user ?? input.fallbackUser ?? null;

  if (resolvedUser === null) {
    return null;
  }

  const expiresAt =
    input.tokens.expiresIn !== undefined
      ? Date.now() + input.tokens.expiresIn * 1000
      : typeof claims?.exp === 'number'
        ? claims.exp * 1000
        : undefined;

  const refreshToken = input.tokens.refreshToken ?? input.previousRefreshToken;

  return {
    provider: 'oidc',
    user: resolvedUser,
    ...(input.tokens.accessToken === undefined ? {} : { accessToken: input.tokens.accessToken }),
    ...(refreshToken === undefined ? {} : { refreshToken }),
    ...(expiresAt === undefined ? {} : { expiresAt }),
  };
}
