import { isApiErrorBody, type ErrorCode, type FieldError } from '@dewem/utils';
import { getApiUrl } from '@/lib/api-client';

export class ApiClientError extends Error {
  readonly code: ErrorCode | null;
  readonly status: number;
  readonly retryable: boolean;
  readonly requestId: string | null;
  readonly retryAfterSeconds: number | null;
  readonly fields: readonly FieldError[];

  constructor(
    message: string,
    options: {
      code?: ErrorCode | null;
      status?: number;
      retryable?: boolean;
      requestId?: string | null;
      retryAfterSeconds?: number | null;
      fields?: readonly FieldError[];
    } = {},
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.code = options.code ?? null;
    this.status = options.status ?? 500;
    this.retryable = options.retryable ?? false;
    this.requestId = options.requestId ?? null;
    this.retryAfterSeconds = options.retryAfterSeconds ?? null;
    this.fields = options.fields ?? [];
  }
}

function parseRetryAfterSeconds(response: Response): number | null {
  const raw = response.headers.get('Retry-After');
  if (!raw) {
    return null;
  }

  const seconds = Number(raw);
  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : null;
}

function toApiClientError(
  payload: unknown,
  response: Response,
): ApiClientError {
  const status = response.status;
  const retryAfterSeconds = parseRetryAfterSeconds(response);

  if (isApiErrorBody(payload)) {
    const { code, message, retryable, requestId, fields } = payload.error;
    const displayMessage =
      code === 'RATE_LIMITED' && retryAfterSeconds
        ? `${message} Try again in ${retryAfterSeconds}s.`
        : message;

    return new ApiClientError(displayMessage, {
      code,
      status,
      retryable,
      requestId: requestId ?? response.headers.get('X-Request-Id'),
      retryAfterSeconds,
      fields: fields ?? [],
    });
  }

  const fallbackMessage =
    status >= 500
      ? 'The service is temporarily unavailable. Please try again shortly.'
      : 'The request could not be completed. Please try again.';

  return new ApiClientError(fallbackMessage, {
    status,
    retryable: status >= 500 || status === 429,
    requestId: response.headers.get('X-Request-Id'),
    retryAfterSeconds,
  });
}

async function performFetch(
  path: string,
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  body?: unknown,
): Promise<{ response: Response; payload: unknown }> {
  let response: Response;
  try {
    response = await fetch(getApiUrl(path), {
      method,
      credentials: 'include',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new ApiClientError(
      'The service is unavailable right now. Please try again in a moment.',
      { code: 'SERVICE_UNAVAILABLE', status: 503, retryable: true },
    );
  }

  if (response.status === 204) {
    return { response, payload: null };
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    if (response.ok) {
      throw new ApiClientError('The server returned an unexpected response.', {
        status: response.status,
      });
    }
  }

  return { response, payload };
}

export async function requestApi(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
    body?: unknown;
    retryOnExpiredSession?: boolean;
  } = {},
): Promise<{ response: Response; payload: unknown }> {
  const { method = 'GET', body, retryOnExpiredSession = false } = options;

  let result = await performFetch(path, method, body);

  if (
    retryOnExpiredSession &&
    result.response.status === 401 &&
    isApiErrorBody(result.payload) &&
    result.payload.error.code === 'SESSION_EXPIRED'
  ) {
    const refreshResult = await performFetch('/v1/auth/refresh', 'POST');
    if (!refreshResult.response.ok) {
      throw toApiClientError(refreshResult.payload, refreshResult.response);
    }

    result = await performFetch(path, method, body);
  }

  if (!result.response.ok) {
    throw toApiClientError(result.payload, result.response);
  }

  return result;
}

export function parseApiResponse<T>(
  schema: {
    safeParse: (
      input: unknown,
    ) => { success: true; data: T } | { success: false };
  },
  payload: unknown,
  status: number,
  errorMessage: string,
): T {
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiClientError(errorMessage, { status });
  }
  return parsed.data;
}

export function getFieldErrorMap(
  fields: readonly FieldError[],
): Record<string, string> {
  const mapped: Record<string, string> = {};
  for (const item of fields) {
    if (!(item.field in mapped)) {
      mapped[item.field] = item.message;
    }
  }
  return mapped;
}
