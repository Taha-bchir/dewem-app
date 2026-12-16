import { Hono, type MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { AppError } from '@dewem/utils';
import type { Profile } from '@dewem/validators';
import type { AccountVariables, Authorize } from '../middleware/authorize';

export type AdminEnv = { Variables: AccountVariables };

/** An admin-only route module, mounted under `/v1/admin` by {@link createAdminRoutes}. */
export type AdminModule = Hono<AdminEnv>;

export type AdminRouteDeps = {
  authorize: Authorize;
  /** Management APIs, by path under `/v1/admin`, e.g. `{ '/routines': routineAdmin }`. */
  modules?: Record<string, AdminModule>;
};

/** What `GET /v1/admin/session` returns: the dashboard opens only on a 200. */
export type AdminSessionResponse = { account: Profile };

/**
 * Checks, without another database read, that `authorize('admin')` already let this
 * request in. Admin modules use it so that mounting one outside {@link createAdminRoutes}
 * fails closed instead of exposing it.
 */
export const assertAdmin: MiddlewareHandler<AdminEnv> = async (c, next) => {
  const account = c.get('account') as Profile | undefined;
  if (!account?.roles.includes('admin')) {
    throw new AppError('FORBIDDEN');
  }
  await next();
};

/**
 * `/v1/admin`: the admin dashboard's API. Every request, including one to a path that does
 * not exist, first passes the shared `authorize('admin')` guard:
 *
 * - no or malformed token: `401 UNAUTHENTICATED`; expired token: `401 SESSION_EXPIRED`;
 * - signed in without the admin role, suspended, or without a profile: `403 FORBIDDEN`.
 *
 * The role is read from the database for each request, never from the token, and denials
 * are logged by user id. Error bodies never say which admin routes exist.
 */
export function createAdminRoutes(deps: AdminRouteDeps) {
  const routes = new Hono<AdminEnv>();

  routes.use('*', deps.authorize('admin'));
  routes.use('*', bodyLimit({ maxSize: 64 * 1024 }));
  routes.use('*', async (c, next) => {
    await next();
    // Admin data must never be cached by browsers or proxies.
    c.header('Cache-Control', 'no-store');
  });

  routes.get('/session', (c) => {
    const body: AdminSessionResponse = { account: c.get('account') };
    return c.json(body, 200);
  });

  for (const [path, module] of Object.entries(deps.modules ?? {})) {
    routes.route(path, module);
  }

  return routes;
}
