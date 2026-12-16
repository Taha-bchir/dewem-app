import { Hono } from 'hono';
import { requestId } from 'hono/request-id';
import { describe, expect, it } from 'vitest';
import { errorHandler } from '../src/middleware/error-handler';
import { assertAdmin } from '../src/routes/admin';
import { errorOf, profileFor, userA } from './auth-helpers';
import {
  adminUser,
  bearer,
  createSprint2TestApp,
  tokens,
} from './sprint2-helpers';

const ADMIN_PATHS = [
  ['GET', '/v1/admin/session'],
  ['GET', '/v1/admin/coach-applications'],
  [
    'POST',
    '/v1/admin/coach-applications/00000000-0000-4000-8000-000000000001/approve',
  ],
  ['GET', '/v1/admin/routines'],
  ['POST', '/v1/admin/routines'],
  ['GET', '/v1/admin/does-not-exist'],
] as const;

describe('/v1/admin access', () => {
  it('lets an active admin in', async () => {
    const { app } = createSprint2TestApp();

    const response = await app.request(
      '/v1/admin/session',
      bearer(tokens.admin),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toMatchObject({
      account: { id: adminUser.id, roles: ['member', 'admin'] },
    });
  });

  it.each(ADMIN_PATHS)(
    'answers 401 to %s %s without a token',
    async (method, path) => {
      const { app } = createSprint2TestApp();

      const response = await app.request(path, { method });

      expect(response.status).toBe(401);
      expect((await errorOf(response)).code).toBe('UNAUTHENTICATED');
    },
  );

  it.each(ADMIN_PATHS)(
    'answers 403 to %s %s for a non-admin',
    async (method, path) => {
      const { app, logger } = createSprint2TestApp();

      const response = await app.request(
        path,
        bearer(tokens.member, { method }),
      );

      expect(response.status).toBe(403);
      const error = await errorOf(response);
      expect(error).toMatchObject({
        code: 'FORBIDDEN',
        message: 'You do not have permission to do this.',
      });
      // The answer is the same for real and unknown paths, and names no role or route.
      expect(JSON.stringify(error)).not.toMatch(
        /admin|coach-applications|routines/i,
      );
      expect(logger.warn).toHaveBeenCalledWith(
        'Access denied: missing role',
        expect.objectContaining({ userId: userA.id, requiredRoles: ['admin'] }),
      );
    },
  );

  it('answers SESSION_EXPIRED for an expired or unknown token', async () => {
    const { app } = createSprint2TestApp();

    const response = await app.request(
      '/v1/admin/session',
      bearer('not-a-real-token'),
    );

    expect(response.status).toBe(401);
    expect((await errorOf(response)).code).toBe('SESSION_EXPIRED');
  });

  it('answers 401 for a malformed Authorization header', async () => {
    const { app } = createSprint2TestApp();

    const response = await app.request('/v1/admin/session', {
      headers: { Authorization: 'Basic abc' },
    });

    expect(response.status).toBe(401);
  });

  it('refuses a suspended admin', async () => {
    const { app, profiles } = createSprint2TestApp();
    profiles.set(adminUser.id, {
      ...profileFor(adminUser, 'suspended'),
      roles: ['member', 'admin'],
    });

    const response = await app.request(
      '/v1/admin/session',
      bearer(tokens.admin),
    );

    expect(response.status).toBe(403);
  });

  it('stops working as soon as the admin role is revoked', async () => {
    const { app, profiles } = createSprint2TestApp();
    expect(
      (await app.request('/v1/admin/session', bearer(tokens.admin))).status,
    ).toBe(200);

    profiles.set(adminUser.id, {
      ...profiles.get(adminUser.id)!,
      roles: ['member'],
    });

    expect(
      (await app.request('/v1/admin/session', bearer(tokens.admin))).status,
    ).toBe(403);
  });

  it('answers 404 to an admin for an admin path that does not exist', async () => {
    const { app } = createSprint2TestApp();

    const response = await app.request(
      '/v1/admin/does-not-exist',
      bearer(tokens.admin),
    );

    expect(response.status).toBe(404);
  });
});

describe('assertAdmin', () => {
  it('fails closed when an admin module is mounted without the admin guard', async () => {
    const adminModule = new Hono();
    adminModule.use('*', assertAdmin);
    adminModule.get('/', (c) => c.json({ secret: true }));

    const app = new Hono();
    app.use('*', requestId());
    app.onError(errorHandler);
    app.route('/oops', adminModule);

    const response = await app.request('/oops');

    expect(response.status).toBe(403);
  });
});
