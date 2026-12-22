import { Hono } from 'hono';
import { AppError } from '@dewem/utils';
import type { FavoriteRoutines } from '@dewem/validators';
import type { Logger } from '../auth/gateway';
import { readIdParam } from '../lib/validation';
import type { AccountVariables, Authorize } from '../middleware/authorize';
import type { FavoriteStore } from '../stores/favorites';

export type FavoriteRouteDeps = {
  authorize: Authorize;
  favorites: FavoriteStore;
  logger: Logger;
};

/**
 * The signed-in user's favorite routines. Mount it at `/v1`:
 *
 * - `PUT /v1/routines/:id/favorite` and `DELETE /v1/routines/:id/favorite`
 * - `GET /v1/me/favorite-routines`
 *
 * The user id always comes from the session, never from the request, so one account can
 * never read or change another's favorites.
 */
export function createFavoriteRoutes(deps: FavoriteRouteDeps) {
  const routes = new Hono<{ Variables: AccountVariables }>();

  routes.put('/routines/:id/favorite', deps.authorize(), async (c) => {
    const routineId = readIdParam(c);
    const userId = c.get('user').id;

    const saved = await deps.favorites.add({
      accessToken: c.get('accessToken'),
      userId,
      routineId,
    });
    // A draft or unknown routine answers like one that does not exist.
    if (!saved) throw new AppError('NOT_FOUND');

    deps.logger.info('Routine favorited', {
      requestId: c.get('requestId'),
      userId,
      routineId,
    });
    return c.body(null, 204);
  });

  routes.delete('/routines/:id/favorite', deps.authorize(), async (c) => {
    const routineId = readIdParam(c);
    const userId = c.get('user').id;

    await deps.favorites.remove({
      accessToken: c.get('accessToken'),
      userId,
      routineId,
    });

    deps.logger.info('Routine unfavorited', {
      requestId: c.get('requestId'),
      userId,
      routineId,
    });
    return c.body(null, 204);
  });

  routes.get('/me/favorite-routines', deps.authorize(), async (c) => {
    const routines = await deps.favorites.list({
      accessToken: c.get('accessToken'),
      userId: c.get('user').id,
    });
    c.header('Cache-Control', 'no-store');
    const body: FavoriteRoutines = { routines };
    return c.json(body, 200);
  });

  return routes;
}
