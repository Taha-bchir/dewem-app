import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { updateFitnessGoalsSchema, type FitnessGoals } from '@dewem/validators';
import type { Logger } from '../auth/gateway';
import { readJsonBody } from '../lib/validation';
import type { AccountVariables, Authorize } from '../middleware/authorize';
import type { FitnessGoalStore } from '../stores/fitness-goals';

export type FitnessGoalRouteDeps = {
  authorize: Authorize;
  goals: FitnessGoalStore;
  logger: Logger;
};

/**
 * `/v1/me/fitness-goals`: the signed-in user's own goals. Like the profile, there is no
 * user id in the path, so a user can never name another account's goals.
 */
export function createFitnessGoalRoutes(deps: FitnessGoalRouteDeps) {
  const routes = new Hono<{ Variables: AccountVariables }>();

  routes.use('*', bodyLimit({ maxSize: 4 * 1024 }));
  routes.use('*', async (c, next) => {
    await next();
    c.header('Cache-Control', 'no-store');
  });

  routes.get('/', deps.authorize(), async (c) => {
    const goals = await deps.goals.read({
      accessToken: c.get('accessToken'),
      userId: c.get('user').id,
    });
    const body: FitnessGoals = { goals };
    return c.json(body, 200);
  });

  routes.put('/', deps.authorize(), async (c) => {
    const input = await readJsonBody(c, updateFitnessGoalsSchema);
    const userId = c.get('user').id;

    const goals = await deps.goals.replace({
      accessToken: c.get('accessToken'),
      userId,
      goals: input.goals,
    });

    deps.logger.info('Fitness goals updated', {
      requestId: c.get('requestId'),
      userId,
      goals,
    });
    const body: FitnessGoals = { goals };
    return c.json(body, 200);
  });

  return routes;
}
