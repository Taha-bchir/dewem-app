import { Hono } from 'hono';
import { AppError, validationError } from '@dewem/utils';
import {
  listRoutinesQuerySchema,
  routineDetailResponseSchema,
  routineIdParamSchema,
  routineListResponseSchema,
} from '@dewem/validators';
import type { Logger } from '../auth/gateway';
import { readQuery } from '../lib/validation';
import type { AccountVariables, Authorize } from '../middleware/authorize';
import type {
  RoutineDetailReader,
  RoutineListReader,
} from '../routines/routine-store';

export type RoutineRouteDeps = {
  authorize: Authorize;
  listPublished: RoutineListReader;
  getPublishedById: RoutineDetailReader;
  logger: Logger;
};

/** Protected published-routine library and detail endpoints under `/v1/routines`. */
export function createRoutineRoutes(deps: RoutineRouteDeps) {
  const routes = new Hono<{ Variables: AccountVariables }>();

  routes.use('*', deps.authorize());
  routes.use('*', async (c, next) => {
    await next();
    c.header('Cache-Control', 'no-store');
  });

  routes.get('/', async (c) => {
    const query = readQuery(c, listRoutinesQuerySchema);
    const accessToken = c.get('accessToken');
    const user = c.get('user');

    const routines = await deps.listPublished({ accessToken, query });
    // Defense-in-depth: never expose draft or archived routines in member list responses.
    const publishedOnly = routines.filter(
      (routine) => routine.status === 'published',
    );

    const payload = routineListResponseSchema.parse({ routines: publishedOnly });

    deps.logger.info('Published routines listed', {
      requestId: c.get('requestId'),
      userId: user.id,
      count: payload.routines.length,
    });

    return c.json(payload, 200);
  });

  routes.get('/:routineId', async (c) => {
    const parsedId = routineIdParamSchema.safeParse({
      routineId: c.req.param('routineId'),
    });
    if (!parsedId.success) {
      throw validationError(parsedId.error.issues);
    }

    const accessToken = c.get('accessToken');
    const user = c.get('user');
    const routine = await deps.getPublishedById({
      accessToken,
      routineId: parsedId.data.routineId,
    });

    if (!routine || routine.status !== 'published') {
      throw new AppError('NOT_FOUND', { message: 'Routine not found' });
    }

    const orderedRoutine = {
      ...routine,
      exercises: [...routine.exercises].sort(
        (a, b) => a.sortOrder - b.sortOrder,
      ),
    };

    const payload = routineDetailResponseSchema.parse({
      routine: orderedRoutine,
    });

    deps.logger.info('Published routine details loaded', {
      requestId: c.get('requestId'),
      userId: user.id,
      routineId: payload.routine.id,
      exerciseCount: payload.routine.exercises.length,
    });

    return c.json(payload, 200);
  });

  return routes;
}
