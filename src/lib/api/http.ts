import type { ProblemDetailItem, ProblemDetails } from './types';

/**
 * Typed transport error.
 *
 * The gateway always answers failures with an RFC 9457 document
 * (`application/problem+json`) carrying a stable machine-readable `code`, the
 * request id and, for validation failures, a list of field errors. Surface all
 * three so callers can branch on `code`, quote the request id to support, and
 * map `errors[]` back onto form fields.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly problem: ProblemDetails;

  constructor(problem: ProblemDetails) {
    super(problem.detail || problem.title);
    this.name = 'ApiError';
    this.status = problem.status;
    this.code = problem.code;
    this.problem = problem;
  }

  get requestId(): string {
    return this.problem.requestId;
  }

  get errors(): readonly ProblemDetailItem[] {
    return this.problem.errors ?? [];
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }

  get isConflict(): boolean {
    return this.status === 409;
  }

  get isRateLimited(): boolean {
    return this.status === 429;
  }

  get isServerError(): boolean {
    return this.status >= 500;
  }

  /** `{ field: message }` projection for react-hook-form `setError`. */
  fieldErrors(): Record<string, string> {
    const result: Record<string, string> = {};
    for (const item of this.errors) {
      if (!(item.path in result)) {
        result[item.path] = item.message;
      }
    }
    return result;
  }
}

export type QueryValue = string | number | boolean | null | undefined;
export type QueryParams = Readonly<Record<string, QueryValue>>;

export interface RequestOptions {
  /** Any plain object; undefined/null entries are dropped. */
  readonly query?: object;
  readonly body?: unknown;
  readonly signal?: AbortSignal;
  readonly idempotencyKey?: string;
  readonly headers?: Readonly<Record<string, string>>;
}

export interface ApiClientOptions {
  /** Origin + prefix, e.g. `http://localhost:3000/api/v1` or `/api/v1`. */
  readonly baseUrl: string;
  /** Resolves the current bearer token (server: session; browser: cookie BFF). */
  readonly getAccessToken?: () => string | null | Promise<string | null>;
  /** Attempts a single token refresh. Return the new token, or null to fail. */
  readonly refreshAccessToken?: () => Promise<string | null>;
  /** Called when an authenticated request cannot be recovered. */
  readonly onUnauthorized?: () => void;
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 20_000;

function buildQuery(path: string, query: object | undefined): string {
  if (query === undefined) {
    return path;
  }
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) {
      continue;
    }
    params.set(key, String(value));
  }
  const serialized = params.toString();
  return serialized.length === 0 ? path : `${path}?${serialized}`;
}

function blankProblem(status: number, detail: string): ProblemDetails {
  return {
    type: 'about:blank',
    title: status >= 500 ? 'Server error' : 'Request failed',
    status,
    detail,
    instance: '',
    code: status >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_FAILED',
    requestId: '',
  };
}

async function toProblem(response: Response): Promise<ProblemDetails> {
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('json')) {
    try {
      const body: unknown = await response.json();
      if (typeof body === 'object' && body !== null && 'code' in body && 'status' in body) {
        return body as ProblemDetails;
      }
      return blankProblem(response.status, `The gateway returned an unexpected ${response.status} response`);
    } catch {
      return blankProblem(response.status, `The gateway returned malformed JSON (${response.status})`);
    }
  }

  const text = (await response.text().catch(() => '')).slice(0, 500);
  return blankProblem(
    response.status,
    text.length > 0 ? text : `The gateway returned ${response.status} ${response.statusText}`,
  );
}

/**
 * Small, dependency-free API client.
 *
 * A fetch implementation is used rather than Axios because the same client runs
 * in three places — React Server Components (Node), route handlers (Node) and
 * the browser (same-origin BFF) — and all three already have fetch. The
 * behaviour Axios would add (interceptors, cancellation) is implemented here in
 * ~100 lines, including single-flight refresh so a burst of queries after an
 * expiry triggers exactly one token exchange.
 */
export class ApiClient {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private refreshInFlight: Promise<string | null> | undefined;

  constructor(private readonly options: ApiClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, '');
    // Browser `fetch` is a Window method: calling an unbound reference as
    // `this.fetchImpl(...)` throws "Illegal invocation". Bind once here so both
    // runtimes can invoke it as an ordinary function.
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
  }

  get<T>(path: string, options: Omit<RequestOptions, 'body'> = {}): Promise<T> {
    return this.request<T>('GET', path, options);
  }

  post<T>(path: string, options: RequestOptions = {}): Promise<T> {
    return this.request<T>('POST', path, options);
  }

  put<T>(path: string, options: RequestOptions = {}): Promise<T> {
    return this.request<T>('PUT', path, options);
  }

  patch<T>(path: string, options: RequestOptions = {}): Promise<T> {
    return this.request<T>('PATCH', path, options);
  }

  delete<T>(path: string, options: RequestOptions = {}): Promise<T> {
    return this.request<T>('DELETE', path, options);
  }

  async request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
    const url = `${this.baseUrl}${buildQuery(path, options.query)}`;

    const send = async (token: string | null): Promise<Response> => {
      const headers: Record<string, string> = {
        accept: 'application/json, application/problem+json',
        ...options.headers,
      };
      if (token !== null) {
        headers.authorization = `Bearer ${token}`;
      }
      if (options.body !== undefined) {
        headers['content-type'] = 'application/json';
      }
      if (options.idempotencyKey !== undefined) {
        headers['idempotency-key'] = options.idempotencyKey;
      }

      return this.fetchImpl(url, {
        method,
        headers,
        signal: options.signal ?? AbortSignal.timeout(this.options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
        cache: 'no-store',
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
      });
    };

    const token = (await this.options.getAccessToken?.()) ?? null;
    let response: Response;
    try {
      response = await send(token);
    } catch (cause) {
      throw new ApiError(
        blankProblem(
          503,
          cause instanceof Error && cause.name === 'TimeoutError'
            ? 'The API gateway did not respond in time'
            : 'The API gateway is unreachable',
        ),
      );
    }

    if (response.status === 401 && this.options.refreshAccessToken !== undefined) {
      const refreshed = await this.refreshOnce();
      if (refreshed !== null) {
        response = await send(refreshed);
      }
    }

    if (!response.ok) {
      const problem = await toProblem(response);
      if (response.status === 401) {
        this.options.onUnauthorized?.();
      }
      throw new ApiError(problem);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (contentType.includes('json')) {
      return (await response.json()) as T;
    }
    return (await response.text()) as T;
  }

  /** De-duplicates concurrent refreshes; one exchange per expiry event. */
  private refreshOnce(): Promise<string | null> {
    this.refreshInFlight ??= (async () => {
      try {
        return (await this.options.refreshAccessToken?.()) ?? null;
      } catch {
        return null;
      }
    })().finally(() => {
      this.refreshInFlight = undefined;
    });

    return this.refreshInFlight;
  }
}
