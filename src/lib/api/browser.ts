import { ApiClient } from './http';
import { createApi } from './endpoints';

/**
 * Browser client.
 *
 * Requests go to the same-origin BFF (`/api/v1/*`), which injects the bearer
 * token from the httpOnly session cookie. That keeps OIDC tokens out of
 * JavaScript, removes the need for a permissive CORS allowlist, and lets the
 * proxy host silent refresh in one place.
 */
export const api = createApi(
  new ApiClient({
    baseUrl: '/api/v1',
    onUnauthorized: () => {
      if (typeof window !== 'undefined') {
        window.location.assign('/login?expired=1');
      }
    },
  }),
);

export type { Api } from './endpoints';
export { ApiError } from './http';
export type { ProblemDetails, ProblemDetailItem } from './types';
