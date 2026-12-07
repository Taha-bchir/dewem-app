import { describe, expect, it } from 'vitest';
import {
  AppError,
  ERROR_CODES,
  ERROR_DEFINITIONS,
  errorCodeFromStatus,
  fromSupabaseAuthError,
  isApiErrorBody,
  validationError,
} from './index';

describe('AppError', () => {
  it('uses the default status, message and retryable flag for its code', () => {
    const error = new AppError('RATE_LIMITED');

    expect(error.status).toBe(429);
    expect(error.message).toBe(ERROR_DEFINITIONS.RATE_LIMITED.message);
    expect(error.retryable).toBe(true);
  });

  it('builds a body with requestId and fields, and leaves out empty extras', () => {
    expect(new AppError('NOT_FOUND').toBody()).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: ERROR_DEFINITIONS.NOT_FOUND.message,
        retryable: false,
      },
    });

    const body = new AppError('VALIDATION_FAILED', {
      fields: [{ field: 'email', message: 'Required' }],
    }).toBody('req-1');

    expect(body.error.requestId).toBe('req-1');
    expect(body.error.fields).toEqual([
      { field: 'email', message: 'Required' },
    ]);
  });

  it('keeps the cause on the error but out of the body', () => {
    const cause = new Error(
      'password authentication failed for user "postgres"',
    );
    const error = new AppError('INTERNAL_ERROR', { cause });

    expect(error.cause).toBe(cause);
    expect(JSON.stringify(error.toBody())).not.toContain('postgres');
  });
});

describe('isApiErrorBody', () => {
  it('accepts every defined error code', () => {
    for (const code of ERROR_CODES) {
      expect(isApiErrorBody(new AppError(code).toBody())).toBe(true);
    }
  });

  it('rejects other values', () => {
    expect(isApiErrorBody(null)).toBe(false);
    expect(isApiErrorBody({ status: 'ok' })).toBe(false);
    expect(isApiErrorBody({ error: 'boom' })).toBe(false);
    expect(isApiErrorBody({ error: { code: 'MADE_UP', message: 'x' } })).toBe(
      false,
    );
  });
});

describe('errorCodeFromStatus', () => {
  it.each([
    [400, 'BAD_REQUEST'],
    [401, 'UNAUTHENTICATED'],
    [403, 'FORBIDDEN'],
    [404, 'NOT_FOUND'],
    [413, 'BAD_REQUEST'],
    [422, 'VALIDATION_FAILED'],
    [429, 'RATE_LIMITED'],
    [500, 'INTERNAL_ERROR'],
    [503, 'SERVICE_UNAVAILABLE'],
  ] as const)('maps %i to %s', (status, code) => {
    expect(errorCodeFromStatus(status)).toBe(code);
  });
});

describe('validationError', () => {
  it('turns issue paths into dot-separated field names', () => {
    const error = validationError([
      { path: ['email'], message: 'Invalid email address' },
      { path: ['address', 'city'], message: 'Required' },
      { path: ['tags', 0], message: 'Too short' },
    ]);

    expect(error.code).toBe('VALIDATION_FAILED');
    expect(error.fields).toEqual([
      { field: 'email', message: 'Invalid email address' },
      { field: 'address.city', message: 'Required' },
      { field: 'tags.0', message: 'Too short' },
    ]);
  });
});

describe('fromSupabaseAuthError', () => {
  it.each([
    ['invalid_credentials', 'INVALID_CREDENTIALS'],
    ['email_not_confirmed', 'EMAIL_NOT_VERIFIED'],
    ['session_expired', 'SESSION_EXPIRED'],
    ['refresh_token_not_found', 'SESSION_EXPIRED'],
    ['otp_expired', 'LINK_EXPIRED'],
    ['over_email_send_rate_limit', 'RATE_LIMITED'],
    ['unexpected_failure', 'SERVICE_UNAVAILABLE'],
  ] as const)('maps %s to %s', (supabaseCode, code) => {
    expect(fromSupabaseAuthError({ code: supabaseCode }).code).toBe(code);
  });

  it('reports password problems against the password field', () => {
    const error = fromSupabaseAuthError({ code: 'weak_password', status: 422 });

    expect(error.code).toBe('VALIDATION_FAILED');
    expect(error.fields).toEqual([
      { field: 'password', message: 'Choose a stronger password.' },
    ]);
  });

  it('does not reveal that an email is already registered', () => {
    const error = fromSupabaseAuthError({
      code: 'user_already_exists',
      status: 422,
    });

    expect(error.code).toBe('CONFLICT');
    expect(error.message.toLowerCase()).not.toContain('exist');
    expect(error.message.toLowerCase()).not.toContain('registered');
  });

  it('falls back to the HTTP status for unknown codes', () => {
    expect(
      fromSupabaseAuthError({ code: 'something_new', status: 429 }).code,
    ).toBe('RATE_LIMITED');
    expect(fromSupabaseAuthError({}).code).toBe('INTERNAL_ERROR');
  });
});
