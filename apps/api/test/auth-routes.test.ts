import { describe, expect, it } from 'vitest';
import { AppError } from '@dewem/utils';
import { AUTH_MESSAGES } from '../src/routes/auth';
import {
  NOW_S,
  cookieHeader,
  createAuthTestApp,
  errorOf,
  postJson,
  profileFor,
  sessionFor,
  setCookies,
  userA,
  userB,
} from './auth-helpers';

describe('POST /v1/auth/register', () => {
  const valid = {
    email: '  Alex@Example.com ',
    password: 'correct horse battery',
    displayName: 'Alex',
  };

  it('signs the new user in when email confirmation is off', async () => {
    const { app, gateway, logger } = createAuthTestApp();
    const session = sessionFor(userA);
    gateway.signUp.mockResolvedValue(session);

    const response = await app.request('/v1/auth/register', postJson(valid));

    expect(response.status).toBe(201);
    expect(gateway.signUp).toHaveBeenCalledWith({
      email: 'alex@example.com',
      password: 'correct horse battery',
      displayName: 'Alex',
      emailRedirectTo: 'http://localhost:3000/auth/confirm',
    });
    expect(await response.json()).toEqual({
      user: { id: userA.id, email: userA.email },
      profile: profileFor(userA),
      session: { expiresAt: new Date((NOW_S + 3600) * 1000).toISOString() },
    });
    const cookies = setCookies(response);
    expect(cookies.get('dewem_access_token')?.value).toBe(session.accessToken);
    expect(cookies.get('dewem_refresh_token')?.value).toBe(
      session.refreshToken,
    );
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(logger.info).toHaveBeenCalledWith('User registered', {
      requestId: expect.any(String),
      userId: userA.id,
    });
  });

  it('asks the user to verify their email when confirmation is on', async () => {
    const { app, gateway } = createAuthTestApp();
    gateway.signUp.mockResolvedValue(null);

    const response = await app.request('/v1/auth/register', postJson(valid));

    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({
      message: AUTH_MESSAGES.verificationSent,
    });
    // No session until the email is verified.
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it('makes the display name optional', async () => {
    const { app, gateway } = createAuthTestApp();
    gateway.signUp.mockResolvedValue(sessionFor(userA));

    const response = await app.request(
      '/v1/auth/register',
      postJson({
        email: 'alex@example.com',
        password: 'correct horse battery',
      }),
    );

    expect(response.status).toBe(201);
    expect(gateway.signUp).toHaveBeenCalledWith(
      expect.not.objectContaining({ displayName: expect.anything() }),
    );
  });

  it('answers a duplicate email with a generic conflict', async () => {
    const { app, gateway } = createAuthTestApp();
    gateway.signUp.mockRejectedValue(
      new AppError('CONFLICT', {
        message: 'Unable to create an account with these details.',
      }),
    );

    const response = await app.request('/v1/auth/register', postJson(valid));

    expect(response.status).toBe(409);
    expect(await errorOf(response)).toMatchObject({
      code: 'CONFLICT',
      message: 'Unable to create an account with these details.',
    });
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it('reports every invalid field and never echoes the password', async () => {
    const { app } = createAuthTestApp();

    const response = await app.request(
      '/v1/auth/register',
      postJson({ email: 'not-an-email', password: 'short' }),
    );
    const error = await errorOf(response);

    expect(response.status).toBe(422);
    expect(error.fields?.map((f) => f.field).sort()).toEqual([
      'email',
      'password',
    ]);
    expect(JSON.stringify(error)).not.toContain('short');
  });

  it('rejects fields the client may not set, such as a role', async () => {
    const { app, gateway } = createAuthTestApp();

    const response = await app.request(
      '/v1/auth/register',
      postJson({ ...valid, role: 'admin' }),
    );

    expect(response.status).toBe(422);
    expect(gateway.signUp).not.toHaveBeenCalled();
  });

  it('only accepts JSON bodies, so plain HTML forms from other sites cannot post', async () => {
    const { app } = createAuthTestApp();

    const response = await app.request('/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify(valid),
    });

    expect(response.status).toBe(400);
    expect((await errorOf(response)).code).toBe('BAD_REQUEST');
  });

  it('passes on Supabase errors as safe codes', async () => {
    const { app, gateway } = createAuthTestApp();
    gateway.signUp.mockRejectedValue(
      new AppError('VALIDATION_FAILED', {
        fields: [{ field: 'password', message: 'Choose a stronger password.' }],
      }),
    );

    const response = await app.request('/v1/auth/register', postJson(valid));

    expect(response.status).toBe(422);
    expect((await errorOf(response)).fields).toEqual([
      { field: 'password', message: 'Choose a stronger password.' },
    ]);
  });
});

describe('POST /v1/auth/verify-email', () => {
  it('confirms the email and signs the user in with HttpOnly cookies', async () => {
    const { app, gateway } = createAuthTestApp();
    const session = sessionFor(userA);
    gateway.verifyEmail.mockResolvedValue(session);

    const response = await app.request(
      '/v1/auth/verify-email',
      postJson({ tokenHash: 'pkce_abc123' }),
    );

    expect(response.status).toBe(200);
    expect(gateway.verifyEmail).toHaveBeenCalledWith('pkce_abc123');
    expect(await response.json()).toEqual({
      user: { id: userA.id, email: userA.email },
      profile: profileFor(userA),
      session: { expiresAt: new Date((NOW_S + 3600) * 1000).toISOString() },
    });

    const cookies = setCookies(response);
    expect(cookies.get('dewem_access_token')).toEqual({
      value: session.accessToken,
      attributes: expect.arrayContaining([
        'httponly',
        'secure',
        'samesite=lax',
        'path=/',
        'max-age=2592000',
      ]),
    });
    expect(cookies.get('dewem_refresh_token')).toEqual({
      value: session.refreshToken,
      attributes: expect.arrayContaining([
        'httponly',
        'secure',
        'samesite=lax',
        'path=/v1/auth',
        'max-age=2592000',
      ]),
    });
  });

  it('never puts the tokens in the response body', async () => {
    const { app, gateway } = createAuthTestApp();
    const session = sessionFor(userA);
    gateway.verifyEmail.mockResolvedValue(session);

    const response = await app.request(
      '/v1/auth/verify-email',
      postJson({ tokenHash: 'pkce_abc123' }),
    );
    const text = await response.text();

    expect(text).not.toContain(session.accessToken);
    expect(text).not.toContain(session.refreshToken);
  });

  it('explains an expired or reused link', async () => {
    const { app, gateway } = createAuthTestApp();
    gateway.verifyEmail.mockRejectedValue(new AppError('LINK_EXPIRED'));

    const response = await app.request(
      '/v1/auth/verify-email',
      postJson({ tokenHash: 'used' }),
    );
    const error = await errorOf(response);

    expect(response.status).toBe(400);
    expect(error).toMatchObject({
      code: 'LINK_EXPIRED',
      message: 'This link is invalid or has expired. Please request a new one.',
    });
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it('requires a token', async () => {
    const { app } = createAuthTestApp();

    const response = await app.request(
      '/v1/auth/verify-email',
      postJson({ tokenHash: '   ' }),
    );

    expect(response.status).toBe(422);
  });
});

describe('POST /v1/auth/verify-email/resend', () => {
  it('gives the same answer for any email address', async () => {
    const { app, gateway } = createAuthTestApp();
    gateway.resendVerification.mockResolvedValue();

    const response = await app.request(
      '/v1/auth/verify-email/resend',
      postJson({ email: 'Someone@Example.com' }),
    );

    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({
      message: AUTH_MESSAGES.verificationResent,
    });
    expect(gateway.resendVerification).toHaveBeenCalledWith(
      'someone@example.com',
      'http://localhost:3000/auth/confirm',
    );
  });

  it('reports rate limits with Retry-After', async () => {
    const { app, gateway } = createAuthTestApp();
    gateway.resendVerification.mockRejectedValue(
      new AppError('RATE_LIMITED', { retryAfterSeconds: 60 }),
    );

    const response = await app.request(
      '/v1/auth/verify-email/resend',
      postJson({ email: 'someone@example.com' }),
    );

    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).toBe('60');
  });
});

describe('POST /v1/auth/sign-in', () => {
  it('signs in and sets the session cookies', async () => {
    const { app, gateway, logger } = createAuthTestApp();
    gateway.signIn.mockResolvedValue(sessionFor(userA));

    const response = await app.request(
      '/v1/auth/sign-in',
      postJson({
        email: 'ALEX@example.com',
        password: 'correct horse battery',
      }),
    );

    expect(response.status).toBe(200);
    expect(gateway.signIn).toHaveBeenCalledWith(
      'alex@example.com',
      'correct horse battery',
    );
    expect(await response.json()).toMatchObject({
      user: { id: userA.id, email: userA.email },
      profile: { id: userA.id, status: 'active', roles: ['member'] },
    });
    expect([...setCookies(response).keys()]).toEqual([
      'dewem_access_token',
      'dewem_refresh_token',
    ]);
    // Audited by user id only: no email address or password in the logs.
    expect(logger.info).toHaveBeenCalledWith('User signed in', {
      requestId: expect.any(String),
      userId: userA.id,
    });
  });

  it('shows one safe message for a wrong email or a wrong password', async () => {
    const { app, gateway } = createAuthTestApp();
    gateway.signIn.mockRejectedValue(new AppError('INVALID_CREDENTIALS'));

    const response = await app.request(
      '/v1/auth/sign-in',
      postJson({ email: 'alex@example.com', password: 'wrong' }),
    );

    expect(response.status).toBe(401);
    expect(await errorOf(response)).toMatchObject({
      code: 'INVALID_CREDENTIALS',
      message: 'Email or password is incorrect.',
      retryable: false,
    });
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it('asks unverified users to verify their email first', async () => {
    const { app, gateway } = createAuthTestApp();
    gateway.signIn.mockRejectedValue(new AppError('EMAIL_NOT_VERIFIED'));

    const response = await app.request(
      '/v1/auth/sign-in',
      postJson({
        email: 'alex@example.com',
        password: 'correct horse battery',
      }),
    );

    expect(response.status).toBe(403);
    expect((await errorOf(response)).code).toBe('EMAIL_NOT_VERIFIED');
  });

  it('refuses suspended accounts and ends the new session', async () => {
    const { app, gateway, profiles } = createAuthTestApp();
    const session = sessionFor(userA);
    gateway.signIn.mockResolvedValue(session);
    profiles.set(userA.id, profileFor(userA, 'suspended'));

    const response = await app.request(
      '/v1/auth/sign-in',
      postJson({
        email: 'alex@example.com',
        password: 'correct horse battery',
      }),
    );

    expect(response.status).toBe(403);
    expect(await errorOf(response)).toMatchObject({
      code: 'FORBIDDEN',
      message: AUTH_MESSAGES.suspended,
    });
    expect(gateway.signOut).toHaveBeenCalledWith(session.accessToken, 'local');
    // Cookies are cleared, never set.
    for (const cookie of setCookies(response).values()) {
      expect(cookie.value).toBe('');
      expect(cookie.attributes).toContain('max-age=0');
    }
  });

  it('fails safely when Supabase is unreachable', async () => {
    const { app, gateway } = createAuthTestApp();
    gateway.signIn.mockRejectedValue(new AppError('SERVICE_UNAVAILABLE'));

    const response = await app.request(
      '/v1/auth/sign-in',
      postJson({ email: 'alex@example.com', password: 'x' }),
    );

    expect(response.status).toBe(503);
    expect((await errorOf(response)).retryable).toBe(true);
  });
});

describe('POST /v1/auth/refresh', () => {
  it('swaps the refresh token for a new session', async () => {
    const { app, gateway } = createAuthTestApp();
    const old = sessionFor(userA, 'old');
    const fresh = sessionFor(userA);
    gateway.refresh.mockResolvedValue(fresh);

    const response = await app.request('/v1/auth/refresh', {
      method: 'POST',
      headers: { Cookie: cookieHeader(old) },
    });

    expect(response.status).toBe(200);
    expect(gateway.refresh).toHaveBeenCalledWith(old.refreshToken);
    const cookies = setCookies(response);
    expect(cookies.get('dewem_access_token')?.value).toBe(fresh.accessToken);
    expect(cookies.get('dewem_refresh_token')?.value).toBe(fresh.refreshToken);
  });

  it('needs the refresh cookie', async () => {
    const { app } = createAuthTestApp();

    const response = await app.request('/v1/auth/refresh', { method: 'POST' });

    expect(response.status).toBe(401);
    expect((await errorOf(response)).code).toBe('UNAUTHENTICATED');
  });

  it('clears the cookies when the refresh token no longer works', async () => {
    const { app, gateway } = createAuthTestApp();
    gateway.refresh.mockRejectedValue(new AppError('SESSION_EXPIRED'));

    const response = await app.request('/v1/auth/refresh', {
      method: 'POST',
      headers: { Cookie: cookieHeader(sessionFor(userA)) },
    });

    expect(response.status).toBe(401);
    expect((await errorOf(response)).code).toBe('SESSION_EXPIRED');
    const cookies = setCookies(response);
    expect(cookies.get('dewem_access_token')?.attributes).toContain(
      'max-age=0',
    );
    expect(cookies.get('dewem_refresh_token')?.attributes).toContain(
      'max-age=0',
    );
  });

  it('keeps the cookies when Supabase is only temporarily unavailable', async () => {
    const { app, gateway } = createAuthTestApp();
    gateway.refresh.mockRejectedValue(new AppError('SERVICE_UNAVAILABLE'));

    const response = await app.request('/v1/auth/refresh', {
      method: 'POST',
      headers: { Cookie: cookieHeader(sessionFor(userA)) },
    });

    expect(response.status).toBe(503);
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it('ends the session of an account suspended since sign-in', async () => {
    const { app, gateway, profiles } = createAuthTestApp();
    gateway.refresh.mockResolvedValue(sessionFor(userA));
    profiles.set(userA.id, profileFor(userA, 'suspended'));

    const response = await app.request('/v1/auth/refresh', {
      method: 'POST',
      headers: { Cookie: cookieHeader(sessionFor(userA, 'old')) },
    });

    expect(response.status).toBe(403);
    expect(gateway.signOut).toHaveBeenCalled();
  });
});

describe('POST /v1/auth/sign-out', () => {
  it('ends this session and clears the cookies', async () => {
    const { app, gateway } = createAuthTestApp();
    const session = sessionFor(userA);

    const response = await app.request('/v1/auth/sign-out', {
      method: 'POST',
      headers: { Cookie: cookieHeader(session) },
    });

    expect(response.status).toBe(204);
    expect(gateway.signOut).toHaveBeenCalledWith(session.accessToken, 'local');
    const cookies = setCookies(response);
    expect(cookies.get('dewem_access_token')?.attributes).toContain(
      'max-age=0',
    );
    expect(cookies.get('dewem_refresh_token')?.attributes).toEqual(
      expect.arrayContaining(['max-age=0', 'path=/v1/auth']),
    );
  });

  it('can end every session of the user', async () => {
    const { app, gateway } = createAuthTestApp();
    const session = sessionFor(userA);

    await app.request('/v1/auth/sign-out?everywhere=true', {
      method: 'POST',
      headers: { Cookie: cookieHeader(session) },
    });

    expect(gateway.signOut).toHaveBeenCalledWith(session.accessToken, 'global');
  });

  it('accepts a bearer token from API clients', async () => {
    const { app, gateway } = createAuthTestApp();

    await app.request('/v1/auth/sign-out', {
      method: 'POST',
      headers: { Authorization: 'Bearer some-access-token' },
    });

    expect(gateway.signOut).toHaveBeenCalledWith('some-access-token', 'local');
  });

  it('uses the refresh token when the access cookie has already expired', async () => {
    const { app, gateway } = createAuthTestApp();
    const fresh = sessionFor(userA, 'new');
    gateway.refresh.mockResolvedValue(fresh);

    const response = await app.request('/v1/auth/sign-out', {
      method: 'POST',
      headers: { Cookie: 'dewem_refresh_token=old-refresh' },
    });

    expect(response.status).toBe(204);
    expect(gateway.refresh).toHaveBeenCalledWith('old-refresh');
    expect(gateway.signOut).toHaveBeenCalledWith(fresh.accessToken, 'local');
  });

  it('still ends the session when the access token in the cookie has expired', async () => {
    const { app, gateway, logger } = createAuthTestApp();
    const fresh = sessionFor(userA, 'new');
    // Supabase refuses the expired token, then accepts the refreshed one.
    gateway.signOut
      .mockRejectedValueOnce(new AppError('SESSION_EXPIRED'))
      .mockResolvedValueOnce();
    gateway.refresh.mockResolvedValue(fresh);

    const response = await app.request('/v1/auth/sign-out?everywhere=true', {
      method: 'POST',
      headers: {
        Cookie:
          'dewem_access_token=expired-token; dewem_refresh_token=old-refresh',
      },
    });

    expect(response.status).toBe(204);
    expect(gateway.signOut).toHaveBeenNthCalledWith(
      1,
      'expired-token',
      'global',
    );
    expect(gateway.refresh).toHaveBeenCalledWith('old-refresh');
    expect(gateway.signOut).toHaveBeenNthCalledWith(
      2,
      fresh.accessToken,
      'global',
    );
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it('does not refresh when the access token ended the session', async () => {
    const { app, gateway } = createAuthTestApp();

    await app.request('/v1/auth/sign-out', {
      method: 'POST',
      headers: { Cookie: cookieHeader(sessionFor(userA)) },
    });

    expect(gateway.signOut).toHaveBeenCalledTimes(1);
    expect(gateway.refresh).not.toHaveBeenCalled();
  });

  it('always succeeds, even without a session or when Supabase fails', async () => {
    const { app, gateway, logger } = createAuthTestApp();
    gateway.signOut.mockRejectedValue(new AppError('SERVICE_UNAVAILABLE'));

    const withoutSession = await app.request('/v1/auth/sign-out', {
      method: 'POST',
    });
    const withFailure = await app.request('/v1/auth/sign-out', {
      method: 'POST',
      headers: { Cookie: cookieHeader(sessionFor(userA)) },
    });

    expect(withoutSession.status).toBe(204);
    expect(withFailure.status).toBe(204);
    expect(logger.warn).toHaveBeenCalledWith(
      'Could not revoke a session',
      expect.objectContaining({ scope: 'local' }),
    );
  });
});

describe('POST /v1/auth/password/forgot', () => {
  it('gives the same answer for any email address', async () => {
    const { app, gateway } = createAuthTestApp();
    gateway.sendPasswordReset.mockResolvedValue();

    const response = await app.request(
      '/v1/auth/password/forgot',
      postJson({ email: 'nobody@example.com' }),
    );

    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({
      message: AUTH_MESSAGES.passwordResetSent,
    });
    expect(gateway.sendPasswordReset).toHaveBeenCalledWith(
      'nobody@example.com',
      'http://localhost:3000/auth/reset-password',
    );
  });
});

describe('POST /v1/auth/password/reset', () => {
  it('sets the new password and signs the user in', async () => {
    const { app, gateway, logger } = createAuthTestApp();
    gateway.resetPassword.mockResolvedValue(sessionFor(userA));

    const response = await app.request(
      '/v1/auth/password/reset',
      postJson({ tokenHash: 'pkce_reset', password: 'a brand new password' }),
    );

    expect(response.status).toBe(200);
    expect(gateway.resetPassword).toHaveBeenCalledWith(
      'pkce_reset',
      'a brand new password',
    );
    expect(setCookies(response).has('dewem_access_token')).toBe(true);
    expect(logger.info).toHaveBeenCalledWith('Password reset', {
      requestId: expect.any(String),
      userId: userA.id,
    });
  });

  it('checks the new password before using the link', async () => {
    const { app, gateway } = createAuthTestApp();

    const response = await app.request(
      '/v1/auth/password/reset',
      postJson({ tokenHash: 'pkce_reset', password: 'short' }),
    );

    expect(response.status).toBe(422);
    expect(gateway.resetPassword).not.toHaveBeenCalled();
  });

  it('explains an expired link', async () => {
    const { app, gateway } = createAuthTestApp();
    gateway.resetPassword.mockRejectedValue(new AppError('LINK_EXPIRED'));

    const response = await app.request(
      '/v1/auth/password/reset',
      postJson({ tokenHash: 'old', password: 'a brand new password' }),
    );

    expect(response.status).toBe(400);
    expect((await errorOf(response)).code).toBe('LINK_EXPIRED');
  });
});

describe('GET /v1/auth/session', () => {
  it('returns the signed-in user from the session cookie', async () => {
    const { app } = createAuthTestApp();

    const response = await app.request('/v1/auth/session', {
      headers: { Cookie: cookieHeader(sessionFor(userA)) },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      user: { id: userA.id, email: userA.email },
      profile: profileFor(userA),
      session: { expiresAt: new Date((NOW_S + 3600) * 1000).toISOString() },
    });
  });

  it('returns the user of a bearer token', async () => {
    const { app } = createAuthTestApp();

    const response = await app.request('/v1/auth/session', {
      headers: { Authorization: `Bearer ${sessionFor(userB).accessToken}` },
    });

    expect(await response.json()).toMatchObject({ user: { id: userB.id } });
  });

  it('only ever shows the caller their own data', async () => {
    const { app, readProfile } = createAuthTestApp();

    await app.request('/v1/auth/session', {
      headers: { Cookie: cookieHeader(sessionFor(userB)) },
    });

    expect(readProfile).toHaveBeenCalledWith({
      accessToken: sessionFor(userB).accessToken,
      userId: userB.id,
    });
    expect(readProfile).not.toHaveBeenCalledWith(
      expect.objectContaining({ userId: userA.id }),
    );
  });

  it('requires a session', async () => {
    const { app } = createAuthTestApp();

    const response = await app.request('/v1/auth/session');

    expect(response.status).toBe(401);
    expect((await errorOf(response)).code).toBe('UNAUTHENTICATED');
  });

  it('tells the client to refresh when the access token has expired', async () => {
    const { app } = createAuthTestApp();

    const response = await app.request('/v1/auth/session', {
      headers: { Cookie: 'dewem_access_token=expired-token' },
    });

    expect(response.status).toBe(401);
    expect((await errorOf(response)).code).toBe('SESSION_EXPIRED');
  });

  it('rejects malformed Authorization headers instead of falling back to cookies', async () => {
    const { app } = createAuthTestApp();

    const response = await app.request('/v1/auth/session', {
      headers: {
        Authorization: 'Basic dXNlcjpwYXNz',
        Cookie: cookieHeader(sessionFor(userA)),
      },
    });

    expect(response.status).toBe(401);
    expect((await errorOf(response)).code).toBe('UNAUTHENTICATED');
  });

  it('refuses suspended accounts', async () => {
    const { app, profiles } = createAuthTestApp();
    profiles.set(userA.id, profileFor(userA, 'suspended'));

    const response = await app.request('/v1/auth/session', {
      headers: { Cookie: cookieHeader(sessionFor(userA)) },
    });

    expect(response.status).toBe(403);
  });
});

describe('request limits', () => {
  it('rejects bodies over 16 KB before reading them', async () => {
    const { app, gateway } = createAuthTestApp();

    const response = await app.request(
      '/v1/auth/sign-in',
      postJson({ email: 'a@example.com', password: 'x'.repeat(20_000) }),
    );

    // The shared error contract reports a 413 from Hono as BAD_REQUEST.
    expect(response.status).toBe(400);
    expect((await errorOf(response)).code).toBe('BAD_REQUEST');
    expect(gateway.signIn).not.toHaveBeenCalled();
  });
});
