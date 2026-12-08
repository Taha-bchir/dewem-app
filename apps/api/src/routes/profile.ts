import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { AppError } from '@dewem/utils';
import { updateProfileSchema } from '@dewem/validators';
import type { Logger } from '../auth/gateway';
import type { ProfileUpdater } from '../auth/profile-store';
import { readJsonBody } from '../lib/validation';
import type { AccountVariables, Authorize } from '../middleware/authorize';

export type ProfileRouteDeps = {
  authorize: Authorize;
  updateProfile: ProfileUpdater;
  logger: Logger;
};

/**
 * `/v1/me/profile`: the signed-in user's own profile. There is no user id in the path,
 * so one user can never name another's profile; the database enforces the same rule.
 */
export function createProfileRoutes(deps: ProfileRouteDeps) {
  const routes = new Hono<{ Variables: AccountVariables }>();

  routes.use('*', bodyLimit({ maxSize: 16 * 1024 }));
  routes.use('*', async (c, next) => {
    await next();
    c.header('Cache-Control', 'no-store');
  });

  routes.get('/', deps.authorize(), (c) => c.json(c.get('account'), 200));

  routes.patch('/', deps.authorize(), async (c) => {
    // Only the display name can change here; status and roles are rejected as unknown fields.
    const changes = await readJsonBody(c, updateProfileSchema);
    const user = c.get('user');

    const profile = await deps.updateProfile({
      accessToken: c.get('accessToken'),
      userId: user.id,
      changes,
    });
    if (!profile) {
      throw new AppError('NOT_FOUND');
    }

    deps.logger.info('Profile updated', {
      requestId: c.get('requestId'),
      userId: user.id,
    });
    return c.json(profile, 200);
  });

  return routes;
}
