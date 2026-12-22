import { Hono } from 'hono';
import { AppError, validationError } from '@dewem/utils';
import {
  adminRoutineListQuerySchema,
  createRoutineSchema,
  routineLibraryQuerySchema,
  updateRoutineSchema,
  type RoutineStatus,
} from '@dewem/validators';
import type { Logger } from '../auth/gateway';
import { readIdParam, readJsonBody, readQuery } from '../lib/validation';
import type { AccountVariables, Authorize } from '../middleware/authorize';
import type { FitnessGoalReader } from '../stores/fitness-goals';
import { toRoutineDetail, type RoutineStore } from '../stores/routines';
import { assertAdmin, type AdminModule } from './admin';

export type RoutineAdminRouteDeps = {
  routines: RoutineStore;
  logger: Logger;
};

/**
 * Admin module for `/v1/admin/routines`: create, list, read, update, publish and
 * unpublish. Mount it with `createAdminRoutes`, which applies the admin guard.
 */
export function createRoutineAdminRoutes(
  deps: RoutineAdminRouteDeps,
): AdminModule {
  const routes: AdminModule = new Hono();
  routes.use('*', assertAdmin);

  routes.get('/', async (c) => {
    const { status } = readQuery(c, adminRoutineListQuerySchema);
    const routines = await deps.routines.list({
      accessToken: c.get('accessToken'),
      status,
    });
    return c.json({ routines }, 200);
  });

  routes.get('/:id', async (c) => {
    const routine = await deps.routines.get({
      accessToken: c.get('accessToken'),
      id: readIdParam(c),
    });
    if (!routine) throw new AppError('NOT_FOUND');
    return c.json(routine, 200);
  });

  routes.post('/', async (c) => {
    const input = await readJsonBody(c, createRoutineSchema);
    const userId = c.get('user').id;
    const routine = await deps.routines.create({
      accessToken: c.get('accessToken'),
      userId,
      input,
    });

    deps.logger.info('Routine created', {
      requestId: c.get('requestId'),
      userId,
      routineId: routine.id,
    });
    return c.json(routine, 201);
  });

  routes.patch('/:id', async (c) => {
    const id = readIdParam(c);
    const changes = await readJsonBody(c, updateRoutineSchema);
    const userId = c.get('user').id;
    const routine = await deps.routines.update({
      accessToken: c.get('accessToken'),
      userId,
      id,
      changes,
    });
    if (!routine) throw new AppError('NOT_FOUND');

    deps.logger.info('Routine updated', {
      requestId: c.get('requestId'),
      userId,
      routineId: id,
      fields: Object.keys(changes),
    });
    return c.json(routine, 200);
  });

  /** Publishing twice, or unpublishing a draft, changes nothing and answers 200. */
  const setStatus = (status: RoutineStatus, event: string) =>
    routes.post(
      `/:id/${status === 'published' ? 'publish' : 'unpublish'}`,
      async (c) => {
        const id = readIdParam(c);
        const accessToken = c.get('accessToken');
        const userId = c.get('user').id;

        const current = await deps.routines.get({ accessToken, id });
        if (!current) throw new AppError('NOT_FOUND');
        if (current.status === status) return c.json(current, 200);

        const routine = await deps.routines.setStatus({
          accessToken,
          userId,
          id,
          status,
        });
        if (!routine) throw new AppError('NOT_FOUND');

        deps.logger.info(event, {
          requestId: c.get('requestId'),
          userId,
          routineId: id,
        });
        return c.json(routine, 200);
      },
    );
  setStatus('published', 'Routine published');
  setStatus('draft', 'Routine unpublished');

  return routes;
}

export type RoutineLibraryRouteDeps = {
  authorize: Authorize;
  routines: RoutineStore;
  readFitnessGoals: FitnessGoalReader;
};

/**
 * `/v1/routines`: the member routine library. Only published routines are listed or
 * readable; a draft or unpublished routine answers 404 like one that does not exist.
 */
export function createRoutineLibraryRoutes(deps: RoutineLibraryRouteDeps) {
  const routes = new Hono<{ Variables: AccountVariables }>();

  routes.get('/', deps.authorize(), async (c) => {
    // `equipment` may be repeated; join the repeats so the schema sees one value.
    const equipment = c.req.queries('equipment');
    const parsed = routineLibraryQuerySchema.safeParse({
      ...c.req.query(),
      ...(equipment && { equipment: equipment.join(',') }),
    });
    if (!parsed.success) throw validationError(parsed.error.issues);
    const query = parsed.data;
    const accessToken = c.get('accessToken');

    // The caller's saved fitness goals narrow the library; with none saved, nothing is
    // filtered out.
    let goals: Awaited<ReturnType<FitnessGoalReader>> | undefined;
    if (query.forMyGoals === 'true') {
      const saved = await deps.readFitnessGoals({
        accessToken,
        userId: c.get('user').id,
      });
      goals = saved.length > 0 ? saved : undefined;
    }

    const { routines, total } = await deps.routines.listPublished({
      accessToken,
      filters: {
        q: query.q,
        goal: query.goal,
        level: query.level,
        goals,
        minDuration: query.minDuration,
        maxDuration: query.maxDuration,
        equipment: query.equipment,
      },
      page: { limit: query.limit, offset: query.offset },
    });
    return c.json(
      { routines, page: { total, limit: query.limit, offset: query.offset } },
      200,
    );
  });

  routes.get('/:id', deps.authorize(), async (c) => {
    const routine = await deps.routines.getPublished({
      accessToken: c.get('accessToken'),
      id: readIdParam(c),
    });
    if (!routine) throw new AppError('NOT_FOUND');
    return c.json(toRoutineDetail(routine), 200);
  });

  return routes;
}
