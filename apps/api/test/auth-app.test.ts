import { describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { errorOf, postJson } from './auth-helpers';

// The real app, as the server runs it. Tests have no Supabase credentials.

describe('CORS', () => {
  it('lets the web app call the API with its cookies', async () => {
    const response = await app.request('/v1/auth/sign-in', {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:3000',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type',
      },
    });

    expect(response.status).toBe(204);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(
      'http://localhost:3000',
    );
    expect(response.headers.get('Access-Control-Allow-Credentials')).toBe(
      'true',
    );
  });

  it('does not allow other websites', async () => {
    const response = await app.request('/v1/auth/session', {
      headers: { Origin: 'https://evil.example.com' },
    });

    expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });
});

describe('/v1/auth on the real app', () => {
  it('validates requests before calling Supabase', async () => {
    const response = await app.request(
      '/v1/auth/sign-in',
      postJson({ email: 'nope', password: '' }),
    );

    expect(response.status).toBe(422);
  });

  it('fails safely when Supabase is not configured', async () => {
    const response = await app.request(
      '/v1/auth/sign-in',
      postJson({
        email: 'alex@example.com',
        password: 'correct horse battery',
      }),
    );

    expect(response.status).toBe(503);
    expect(await errorOf(response)).toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
      retryable: true,
    });
  });

  it('never treats a request as signed in without a verified token', async () => {
    const response = await app.request('/v1/auth/session', {
      headers: { Cookie: 'dewem_access_token=made-up' },
    });

    // No Supabase URL means no keys to check tokens against: refuse, don't guess.
    expect(response.status).toBe(503);
  });
});

describe('/v1/me/profile on the real app', () => {
  it('requires a signed-in user', async () => {
    const response = await app.request('/v1/me/profile');

    expect(response.status).toBe(401);
    expect((await errorOf(response)).code).toBe('UNAUTHENTICATED');
  });

  it('lets the web app send PATCH requests', async () => {
    const response = await app.request('/v1/me/profile', {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:3000',
        'Access-Control-Request-Method': 'PATCH',
        'Access-Control-Request-Headers': 'content-type',
      },
    });

    expect(response.status).toBe(204);
    expect(response.headers.get('Access-Control-Allow-Methods')).toContain(
      'PATCH',
    );
  });
});
