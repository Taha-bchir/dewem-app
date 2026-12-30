import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import {
  updateCalorieInputsSchema,
  type CalorieInputs,
} from '@dewem/validators';
import type { Logger } from '../auth/gateway';
import { localDay } from '../lib/calendar';
import { describeCalorieTarget } from '../lib/calorie-target';
import type { UserScope } from '../lib/supabase';
import { readJsonBody } from '../lib/validation';
import type { AccountVariables, Authorize } from '../middleware/authorize';
import type { CalorieTargetStore } from '../stores/calorie-targets';
import type { FitnessGoalReader } from '../stores/fitness-goals';

export type CalorieTargetRouteDeps = {
  authorize: Authorize;
  calorieTargets: CalorieTargetStore;
  readFitnessGoals: FitnessGoalReader;
  logger: Logger;
};

/**
 * The signed-in user's daily calorie target. Mount it at `/v1/me/calorie-target`:
 *
 * - `GET /v1/me/calorie-target` answers the target, or which inputs are missing
 * - `PATCH /v1/me/calorie-target/inputs` changes the inputs and answers the same
 *
 * The goals are changed through `/v1/me/fitness-goals`; the target follows by itself.
 */
export function createCalorieTargetRoutes(deps: CalorieTargetRouteDeps) {
  const routes = new Hono<{ Variables: AccountVariables }>();

  routes.use('*', bodyLimit({ maxSize: 4 * 1024 }));
  routes.use('*', async (c, next) => {
    await next();
    c.header('Cache-Control', 'no-store');
  });

  async function describe(scope: UserScope, inputs: CalorieInputs) {
    const [goals, target] = await Promise.all([
      deps.readFitnessGoals(scope),
      deps.calorieTargets.readTarget(scope),
    ]);
    // The database calculates ages in UTC as well.
    const today = localDay(new Date(), 'UTC');
    return describeCalorieTarget({ inputs, goals, target, today });
  }

  routes.get('/', deps.authorize(), async (c) => {
    const scope = {
      accessToken: c.get('accessToken'),
      userId: c.get('user').id,
    };
    const inputs = await deps.calorieTargets.readInputs(scope);
    return c.json(await describe(scope, inputs), 200);
  });

  routes.patch('/inputs', deps.authorize(), async (c) => {
    const changes = await readJsonBody(c, updateCalorieInputsSchema);
    const scope = {
      accessToken: c.get('accessToken'),
      userId: c.get('user').id,
    };
    const inputs = await deps.calorieTargets.saveInputs({ ...scope, changes });
    // Health data is private: the log says that it changed, never what it is.
    deps.logger.info('Calorie inputs updated', {
      requestId: c.get('requestId'),
      userId: scope.userId,
    });
    return c.json(await describe(scope, inputs), 200);
  });

  return routes;
}
