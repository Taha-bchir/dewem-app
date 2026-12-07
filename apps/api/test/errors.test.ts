import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { requestId } from 'hono/request-id';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppError, isApiErrorBody, type ApiErrorBody } from '@dewem/utils';
import { app } from '../src/app';
import { errorHandler, notFoundHandler } from '../src/middleware/error-handler';

/** A throwaway app with the real error handling and routes that throw on purpose. */
function createTestApp() {
  const testApp = new Hono();
  testApp.use('*', requestId());
  testApp.onError(errorHandler);
  testApp.notFound(notFoundHandler);

  testApp.get('/invalid-credentials', () => {
    throw new AppError('INVALID_CREDENTIALS');
  });
  testApp.get('/validation', () => {
    throw new AppError('VALIDATION_FAILED', {
      fields: [{ field: 'email', message: 'Enter a valid email address.' }],
    });
  });
  testApp.get('/rate-limited', () => {
    throw new AppError('RATE_LIMITED', { retryAfterSeconds: 30 });
  });
  testApp.get('/http-exception', () => {
    throw new HTTPException(413, {
      message: 'Payload Too Large: limit is 1mb at parser.ts:42',
    });
  });
  testApp.get('/crash', () => {
    throw new Error('connect ECONNREFUSED 10.0.0.12:5432 (user=postgres)');
  });
  testApp.post('/json', async (c) => c.json(await c.req.json()));

  return testApp;
}

async function readError(response: Response): Promise<ApiErrorBody> {
  const body: unknown = await response.json();
  expect(isApiErrorBody(body)).toBe(true);
  return body as ApiErrorBody;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('error handling', () => {
  const testApp = createTestApp();

  it('returns AppError codes with their status and a request id', async () => {
    const response = await testApp.request('/invalid-credentials');
    const { error } = await readError(response);

    expect(response.status).toBe(401);
    expect(error).toMatchObject({
      code: 'INVALID_CREDENTIALS',
      message: 'Email or password is incorrect.',
      retryable: false,
    });
    expect(error.requestId).toBeTruthy();
    expect(response.headers.get('X-Request-Id')).toBe(error.requestId);
  });

  it('includes field errors for validation failures', async () => {
    const response = await testApp.request('/validation');
    const { error } = await readError(response);

    expect(response.status).toBe(422);
    expect(error.fields).toEqual([
      { field: 'email', message: 'Enter a valid email address.' },
    ]);
  });

  it('sets Retry-After when the error has one', async () => {
    const response = await testApp.request('/rate-limited');
    const { error } = await readError(response);

    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).toBe('30');
    expect(error.retryable).toBe(true);
  });

  it('maps an HTTPException to its code and hides its message', async () => {
    const response = await testApp.request('/http-exception');
    const { error } = await readError(response);

    expect(response.status).toBe(400);
    expect(error.code).toBe('BAD_REQUEST');
    expect(JSON.stringify(error)).not.toContain('parser.ts');
  });

  it('hides unexpected errors behind INTERNAL_ERROR and logs the details', async () => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    const response = await testApp.request('/crash');
    const { error } = await readError(response);

    expect(response.status).toBe(500);
    expect(error.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(error)).not.toContain('ECONNREFUSED');

    const logged = consoleError.mock.calls
      .map((call) => String(call[0]))
      .join('\n');
    expect(logged).toContain('ECONNREFUSED');
    expect(logged).toContain(error.requestId);
  });

  it('answers malformed JSON with BAD_REQUEST', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const response = await testApp.request('/json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"email": ',
    });
    const { error } = await readError(response);

    expect(response.status).toBe(400);
    expect(error.code).toBe('BAD_REQUEST');
  });

  it('returns NOT_FOUND for unknown routes', async () => {
    const response = await testApp.request('/does-not-exist');
    const { error } = await readError(response);

    expect(response.status).toBe(404);
    expect(error.code).toBe('NOT_FOUND');
  });
});

describe('real app', () => {
  it('uses the error format for unknown routes', async () => {
    const response = await app.request('/nope');
    const { error } = await readError(response);

    expect(response.status).toBe(404);
    expect(error.code).toBe('NOT_FOUND');
  });

  it('does not leak database errors from /health/db', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubEnv('DATABASE_URL', '');

    const response = await app.request('/health/db');
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body).toEqual({
      status: 'unavailable',
      timestamp: expect.any(String),
    });

    vi.unstubAllEnvs();
  });
});
