import { Hono } from 'hono';
import { AppError } from '@dewem/utils';
import { updateMealEntrySchema } from '@dewem/validators';
import type { Logger } from '../auth/gateway';
import { readIdParam, readJsonBody } from '../lib/validation';
import type { AccountVariables, Authorize } from '../middleware/authorize';
import type { MealEntryStore } from '../stores/meal-entries';

export type MealEntryRouteDeps = {
  authorize: Authorize;
  mealEntries: MealEntryStore;
  logger: Logger;
};

/**
 * Changes to the signed-in user's meal entries. Mount it at `/v1/me/meal-entries`:
 *
 * - `PATCH /v1/me/meal-entries/:id`
 * - `DELETE /v1/me/meal-entries/:id`
 *
 * The user id always comes from the session, never from the request. Another user's entry
 * answers `404` like one that does not exist, so ids reveal nothing.
 */
export function createMealEntryRoutes(deps: MealEntryRouteDeps) {
  const routes = new Hono<{ Variables: AccountVariables }>();

  routes.patch('/:id', deps.authorize(), async (c) => {
    const id = readIdParam(c);
    const changes = await readJsonBody(c, updateMealEntrySchema);
    const userId = c.get('user').id;

    const entry = await deps.mealEntries.update({
      accessToken: c.get('accessToken'),
      userId,
      id,
      changes,
    });
    if (!entry) throw new AppError('NOT_FOUND');

    deps.logger.info('Meal entry updated', {
      requestId: c.get('requestId'),
      userId,
      mealEntryId: id,
    });
    c.header('Cache-Control', 'no-store');
    return c.json(entry, 200);
  });

  routes.delete('/:id', deps.authorize(), async (c) => {
    const id = readIdParam(c);
    const userId = c.get('user').id;

    const removed = await deps.mealEntries.remove({
      accessToken: c.get('accessToken'),
      userId,
      id,
    });
    if (!removed) throw new AppError('NOT_FOUND');

    deps.logger.info('Meal entry deleted', {
      requestId: c.get('requestId'),
      userId,
      mealEntryId: id,
    });
    return c.body(null, 204);
  });

  return routes;
}
