import { Hono } from 'hono';
import { requestId } from 'hono/request-id';
import { describe, expect, it, vi } from 'vitest';
import type { AppRole, Profile } from '@dewem/validators';
import {
  AUTHORIZATION_MESSAGES,
  createAuthorize,
  type AccountVariables,
} from '../src/middleware/authorize';
import { errorHandler, notFoundHandler } from '../src/middleware/error-handler';
import {
  NOW_S,
  errorOf,
  fakeVerifier,
  profileFor,
  sessionFor,
  userA,
} from './auth-helpers';

const token = sessionFor(userA).accessToken;

/** A throwaway app with one route per kind of protection. */
function createGuardedApp(account: Profile | null) {
  const readProfile = vi.fn(async () => account);
  const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
  const authorize = createAuthorize({
    verifyAccessToken: fakeVerifier({
      [token]: { ...userA, expiresAt: NOW_S + 3600 },
    }),
    readProfile,
    logger,
  });

  const app = new Hono<{ Variables: AccountVariables }>();
  app.use('*', requestId());
  app.onError(errorHandler);
  app.notFound(notFoundHandler);
  app.get('/any', authorize(), (c) =>
    c.json({ userId: c.get('user').id, roles: c.get('account').roles }),
  );
  app.post('/admin-only', authorize('admin'), (c) => c.json({ ok: true }));
  app.get('/coach-or-admin', authorize('coach', 'admin'), (c) =>
    c.json({ ok: true }),
  );

  return { app, readProfile, logger };
}

const withRoles = (...roles: AppRole[]): Profile => ({
  ...profileFor(userA),
  roles,
});
const bearer = { headers: { Authorization: `Bearer ${token}` } };

describe('authorize()', () => {
  it('lets in any signed-in user with an active account', async () => {
    const { app } = createGuardedApp(withRoles('member'));

    const response = await app.request('/any', bearer);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      userId: userA.id,
      roles: ['member'],
    });
  });

  it('accepts the session cookie too', async () => {
    const { app } = createGuardedApp(withRoles('member'));

    const response = await app.request('/any', {
      headers: { Cookie: `dewem_access_token=${token}` },
    });

    expect(response.status).toBe(200);
  });

  it('refuses requests without a token', async () => {
    const { app, readProfile } = createGuardedApp(withRoles('admin'));

    const response = await app.request('/any');

    expect(response.status).toBe(401);
    expect((await errorOf(response)).code).toBe('UNAUTHENTICATED');
    expect(readProfile).not.toHaveBeenCalled();
  });

  it('asks for a refresh when the token has expired', async () => {
    const { app } = createGuardedApp(withRoles('admin'));

    const response = await app.request('/any', {
      headers: { Authorization: 'Bearer expired-token' },
    });

    expect(response.status).toBe(401);
    expect((await errorOf(response)).code).toBe('SESSION_EXPIRED');
  });

  it('refuses suspended accounts, whatever their roles', async () => {
    const { app } = createGuardedApp({
      ...withRoles('admin'),
      status: 'suspended',
    });

    const response = await app.request('/admin-only', {
      method: 'POST',
      ...bearer,
    });

    expect(response.status).toBe(403);
    expect(await errorOf(response)).toMatchObject({
      code: 'FORBIDDEN',
      message: AUTHORIZATION_MESSAGES.suspended,
    });
  });

  it('refuses users without a profile', async () => {
    const { app } = createGuardedApp(null);

    const response = await app.request('/any', bearer);

    expect(response.status).toBe(403);
    expect((await errorOf(response)).message).toBe(
      AUTHORIZATION_MESSAGES.noProfile,
    );
  });
});

describe('authorize(...roles)', () => {
  it('lets in users who hold the role', async () => {
    const { app } = createGuardedApp(withRoles('member', 'admin'));

    const response = await app.request('/admin-only', {
      method: 'POST',
      ...bearer,
    });

    expect(response.status).toBe(200);
  });

  it('refuses members with a generic message and logs the denial', async () => {
    const { app, logger } = createGuardedApp(withRoles('member'));

    const response = await app.request('/admin-only', {
      method: 'POST',
      ...bearer,
    });

    expect(response.status).toBe(403);
    expect(await errorOf(response)).toMatchObject({
      code: 'FORBIDDEN',
      message: 'You do not have permission to do this.',
    });
    expect(logger.warn).toHaveBeenCalledWith('Access denied: missing role', {
      requestId: expect.any(String),
      userId: userA.id,
      method: 'POST',
      path: '/admin-only',
      requiredRoles: ['admin'],
    });
  });

  it('accepts any one of several roles', async () => {
    const coach = createGuardedApp(withRoles('member', 'coach'));
    const admin = createGuardedApp(withRoles('member', 'admin'));
    const member = createGuardedApp(withRoles('member'));

    expect((await coach.app.request('/coach-or-admin', bearer)).status).toBe(
      200,
    );
    expect((await admin.app.request('/coach-or-admin', bearer)).status).toBe(
      200,
    );
    expect((await member.app.request('/coach-or-admin', bearer)).status).toBe(
      403,
    );
  });

  it('reads roles from the database on every request, so a revoked role stops working at once', async () => {
    const { app, readProfile } = createGuardedApp(withRoles('member', 'admin'));
    const first = await app.request('/admin-only', {
      method: 'POST',
      ...bearer,
    });

    readProfile.mockResolvedValue(withRoles('member'));
    const second = await app.request('/admin-only', {
      method: 'POST',
      ...bearer,
    });

    expect(first.status).toBe(200);
    expect(second.status).toBe(403);
    expect(readProfile).toHaveBeenCalledWith({
      accessToken: token,
      userId: userA.id,
    });
  });

  it('ignores roles a client claims in the request', async () => {
    const { app } = createGuardedApp(withRoles('member'));

    const response = await app.request('/admin-only?role=admin', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'X-Role': 'admin',
      },
      body: JSON.stringify({ role: 'admin', roles: ['admin'] }),
    });

    expect(response.status).toBe(403);
  });
});
