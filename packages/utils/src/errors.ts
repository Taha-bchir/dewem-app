/**
 * Shared API error contract.
 *
 * Every error the API returns has this shape:
 *
 * ```json
 * {
 *   "error": {
 *     "code": "INVALID_CREDENTIALS",
 *     "message": "Email or password is incorrect.",
 *     "retryable": false,
 *     "requestId": "f3a1…",
 *     "fields": [{ "field": "email", "message": "Enter a valid email address." }]
 *   }
 * }
 * ```
 *
 * `code` is stable and meant for programs: clients branch on it to choose a recovery
 * action. `message` is safe to show to users and never contains internal details.
 */

export const ERROR_DEFINITIONS = {
  BAD_REQUEST: {
    status: 400,
    message: 'The request could not be processed.',
    retryable: false,
  },
  VALIDATION_FAILED: {
    status: 422,
    message: 'Some of the information provided is invalid.',
    retryable: false,
  },
  INVALID_CREDENTIALS: {
    status: 401,
    message: 'Email or password is incorrect.',
    retryable: false,
  },
  UNAUTHENTICATED: {
    status: 401,
    message: 'You need to sign in to continue.',
    retryable: false,
  },
  SESSION_EXPIRED: {
    status: 401,
    message: 'Your session has expired. Please sign in again.',
    retryable: false,
  },
  EMAIL_NOT_VERIFIED: {
    status: 403,
    message: 'Please verify your email address before signing in.',
    retryable: false,
  },
  LINK_EXPIRED: {
    status: 400,
    message: 'This link is invalid or has expired. Please request a new one.',
    retryable: false,
  },
  FORBIDDEN: {
    status: 403,
    message: 'You do not have permission to do this.',
    retryable: false,
  },
  NOT_FOUND: {
    status: 404,
    message: 'The requested resource was not found.',
    retryable: false,
  },
  CONFLICT: {
    status: 409,
    message: 'This request conflicts with the current state of the resource.',
    retryable: false,
  },
  RATE_LIMITED: {
    status: 429,
    message: 'Too many attempts. Please wait a moment and try again.',
    retryable: true,
  },
  INTERNAL_ERROR: {
    status: 500,
    message: 'Something went wrong on our side. Please try again later.',
    retryable: true,
  },
  SERVICE_UNAVAILABLE: {
    status: 503,
    message:
      'The service is temporarily unavailable. Please try again shortly.',
    retryable: true,
  },
} as const satisfies Record<
  string,
  { status: number; message: string; retryable: boolean }
>;

export type ErrorCode = keyof typeof ERROR_DEFINITIONS;

export const ERROR_CODES = Object.keys(ERROR_DEFINITIONS) as ErrorCode[];

export type ErrorStatus = (typeof ERROR_DEFINITIONS)[ErrorCode]['status'];

export type FieldError = {
  /** Dot-separated path to the input, such as `email` or `address.city`. */
  field: string;
  message: string;
};

export type ApiError = {
  code: ErrorCode;
  message: string;
  retryable: boolean;
  requestId?: string;
  fields?: FieldError[];
};

export type ApiErrorBody = { error: ApiError };

export type AppErrorOptions = {
  /** User-safe message that replaces the default message for the code. */
  message?: string;
  fields?: FieldError[];
  /** Sent as the `Retry-After` header. */
  retryAfterSeconds?: number;
  /** The underlying error. It is logged, never sent to the client. */
  cause?: unknown;
};

/**
 * An expected error that is safe to return to the client. Throw it from any handler,
 * and the API's error handler turns it into an {@link ApiErrorBody}.
 */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: ErrorStatus;
  readonly retryable: boolean;
  readonly fields?: FieldError[];
  readonly retryAfterSeconds?: number;

  constructor(code: ErrorCode, options: AppErrorOptions = {}) {
    const definition = ERROR_DEFINITIONS[code];
    super(options.message ?? definition.message, { cause: options.cause });
    this.name = 'AppError';
    this.code = code;
    this.status = definition.status;
    this.retryable = definition.retryable;
    this.fields = options.fields;
    this.retryAfterSeconds = options.retryAfterSeconds;
  }

  toBody(requestId?: string): ApiErrorBody {
    return {
      error: {
        code: this.code,
        message: this.message,
        retryable: this.retryable,
        ...(requestId ? { requestId } : {}),
        ...(this.fields?.length ? { fields: this.fields } : {}),
      },
    };
  }
}

export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError;
}

/** Narrows an unknown response body to an {@link ApiErrorBody}. For clients. */
export function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== 'object' || value === null || !('error' in value)) {
    return false;
  }

  const { error } = value;

  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string' &&
    error.code in ERROR_DEFINITIONS &&
    'message' in error &&
    typeof error.message === 'string'
  );
}

/** Picks the error code for an HTTP status that has no more specific code. */
export function errorCodeFromStatus(status: number): ErrorCode {
  if (status === 401) return 'UNAUTHENTICATED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'CONFLICT';
  if (status === 422) return 'VALIDATION_FAILED';
  if (status === 429) return 'RATE_LIMITED';
  if (status === 502 || status === 503 || status === 504) {
    return 'SERVICE_UNAVAILABLE';
  }
  if (status >= 400 && status < 500) return 'BAD_REQUEST';
  return 'INTERNAL_ERROR';
}

/** The issue shape shared by Zod and other schema validators. */
export type ValidationIssue = {
  path: readonly PropertyKey[];
  message: string;
};

/** Builds a `VALIDATION_FAILED` error, with one entry per invalid field. */
export function validationError(issues: readonly ValidationIssue[]): AppError {
  return new AppError('VALIDATION_FAILED', {
    fields: issues.map((issue) => ({
      field: issue.path.map(String).join('.'),
      message: issue.message,
    })),
  });
}
