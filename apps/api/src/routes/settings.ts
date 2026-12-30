import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { updateUserSettingsSchema } from '@dewem/validators';
import type { Logger } from '../auth/gateway';
import { readJsonBody } from '../lib/validation';
import type { AccountVariables, Authorize } from '../middleware/authorize';
import type { UserSettingsStore } from '../stores/user-settings';

export type SettingsRouteDeps = {
  authorize: Authorize;
  settings: UserSettingsStore;
  logger: Logger;
};

/**
 * `/v1/me/settings`: the signed-in user's own settings. The time zone decides where their
 * days start and end in the meal and workout history.
 */
export function createSettingsRoutes(deps: SettingsRouteDeps) {
  const routes = new Hono<{ Variables: AccountVariables }>();

  routes.use('*', bodyLimit({ maxSize: 4 * 1024 }));
  routes.use('*', async (c, next) => {
    await next();
    c.header('Cache-Control', 'no-store');
  });

  routes.get('/', deps.authorize(), async (c) =>
    c.json(
      await deps.settings.read({
        accessToken: c.get('accessToken'),
        userId: c.get('user').id,
      }),
      200,
    ),
  );

  routes.patch('/', deps.authorize(), async (c) => {
    const changes = await readJsonBody(c, updateUserSettingsSchema);
    const userId = c.get('user').id;
    const settings = await deps.settings.update({
      accessToken: c.get('accessToken'),
      userId,
      changes,
    });
    deps.logger.info('Settings updated', {
      requestId: c.get('requestId'),
      userId,
    });
    return c.json(settings, 200);
  });

  return routes;
}
