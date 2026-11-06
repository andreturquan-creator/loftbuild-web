import { getSession } from '@/lib/auth/session';
import { createApi, type Api } from './endpoints';
import { ApiClient, ApiError } from './http';
import type { ProblemDetails } from './types';

/**
 * Server-side client used by React Server Components.
 *
 * It talks to the gateway directly (no BFF hop) with the access token from the
 * sealed session. It deliberately does not attempt refresh: an RSC render
 * cannot persist a rotated cookie, so `requireSession()` redirects through
 * `/api/auth/refresh` when the token is near expiry.
 */

export function getApiBaseUrl(): string {
  const origin = (process.env.API_BASE_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
  const prefix = process.env.API_PREFIX ?? '/api/v1';
  return `${origin}${prefix.startsWith('/') ? prefix : `/${prefix}`}`;
}

export async function getServerApi(): Promise<Api> {
  const session = await getSession();
  return createApi(
    new ApiClient({
      baseUrl: getApiBaseUrl(),
      getAccessToken: () => session?.accessToken ?? null,
    }),
  );
}

export type Result<T> = { readonly ok: true; readonly data: T } | { readonly ok: false; readonly error: ApiError };

/**
 * Wraps a gateway read so a page can render a degraded state instead of a 500
 * when a module is disabled or the gateway is briefly unavailable.
 */
export async function attempt<T>(operation: Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await operation };
  } catch (error) {
    if (error instanceof ApiError) {
      return { ok: false, error };
    }
    const problem: ProblemDetails = {
      type: 'about:blank',
      title: 'Unexpected error',
      status: 500,
      detail: error instanceof Error ? error.message : 'Unknown error',
      instance: '',
      code: 'INTERNAL_ERROR',
      requestId: '',
    };
    return { ok: false, error: new ApiError(problem) };
  }
}

export { ApiError };
