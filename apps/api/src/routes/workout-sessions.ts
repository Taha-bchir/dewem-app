import { Hono } from 'hono';
import { AppError } from '@dewem/utils';
import {
  completedWorkoutsQuerySchema,
  exercisePositionSchema,
  recordProgressSchema,
  startWorkoutSessionSchema,
  workoutHistoryQuerySchema,
  type CompletedWorkout,
  type CompletedWorkoutList,
  type WorkoutSession,
  type WorkoutSessionList,
} from '@dewem/validators';
import type { Logger } from '../auth/gateway';
import { addDays, localDay, startOfDay } from '../lib/calendar';
import { readIdParam, readJsonBody, readQuery } from '../lib/validation';
import type { AccountVariables, Authorize } from '../middleware/authorize';
import type { UserSettingsStore } from '../stores/user-settings';
import type { WorkoutSessionStore } from '../stores/workout-sessions';

export type WorkoutSessionRouteDeps = {
  authorize: Authorize;
  workoutSessions: WorkoutSessionStore;
  readSettings: UserSettingsStore['read'];
  logger: Logger;
};

/** `null` for a session that is not completed: it has no place in the history. */
function toCompletedWorkout(
  { status, abandonedAt, completedAt, ...session }: WorkoutSession,
  timeZone: string,
): CompletedWorkout | null {
  if (status !== 'completed' || abandonedAt || !completedAt) return null;
  return {
    ...session,
    completedAt,
    completedOn: localDay(new Date(completedAt), timeZone),
  };
}

/**
 * The signed-in user's workout sessions. Mount it at `/v1`:
 *
 * - `POST /v1/workout-sessions` starts a session (`201`), or returns the one already in
 *   progress for the routine (`200`)
 * - `GET /v1/workout-sessions/:id`
 * - `PATCH /v1/workout-sessions/:id/exercises/:position` records progress
 * - `POST /v1/workout-sessions/:id/complete` and `/abandon`
 * - `GET /v1/me/workout-sessions` lists sessions of any status, without their exercises
 * - `GET /v1/me/workout-history` is the history: completed workouts only, in full
 *
 * The user id always comes from the session, never from the request, and another user's
 * session answers `404` like one that does not exist.
 */
export function createWorkoutSessionRoutes(deps: WorkoutSessionRouteDeps) {
  const routes = new Hono<{ Variables: AccountVariables }>();

  routes.post('/workout-sessions', deps.authorize(), async (c) => {
    const { routineId } = await readJsonBody(c, startWorkoutSessionSchema);
    const userId = c.get('user').id;

    const started = await deps.workoutSessions.start({
      accessToken: c.get('accessToken'),
      userId,
      routineId,
    });
    // A draft or unknown routine answers like one that does not exist.
    if (!started) throw new AppError('NOT_FOUND');

    if (started.created) {
      deps.logger.info('Workout session started', {
        requestId: c.get('requestId'),
        userId,
        sessionId: started.session.id,
        routineId,
      });
    }
    c.header('Cache-Control', 'no-store');
    return c.json(started.session, started.created ? 201 : 200);
  });

  routes.get('/workout-sessions/:id', deps.authorize(), async (c) => {
    const session = await deps.workoutSessions.get({
      accessToken: c.get('accessToken'),
      userId: c.get('user').id,
      id: readIdParam(c),
    });
    if (!session) throw new AppError('NOT_FOUND');
    c.header('Cache-Control', 'no-store');
    return c.json(session, 200);
  });

  routes.patch(
    '/workout-sessions/:id/exercises/:position',
    deps.authorize(),
    async (c) => {
      const id = readIdParam(c);
      // A position that cannot name an exercise answers 404, like a malformed id.
      const position = exercisePositionSchema.safeParse(
        c.req.param('position'),
      );
      if (!position.success) throw new AppError('NOT_FOUND');
      const { completedSets } = await readJsonBody(c, recordProgressSchema);

      const session = await deps.workoutSessions.recordProgress({
        accessToken: c.get('accessToken'),
        userId: c.get('user').id,
        id,
        position: position.data,
        completedSets,
      });
      if (!session) throw new AppError('NOT_FOUND');
      c.header('Cache-Control', 'no-store');
      return c.json(session, 200);
    },
  );

  routes.post('/workout-sessions/:id/complete', deps.authorize(), async (c) => {
    const userId = c.get('user').id;
    const session = await deps.workoutSessions.complete({
      accessToken: c.get('accessToken'),
      userId,
      id: readIdParam(c),
    });
    if (!session) throw new AppError('NOT_FOUND');

    deps.logger.info('Workout session completed', {
      requestId: c.get('requestId'),
      userId,
      sessionId: session.id,
    });
    c.header('Cache-Control', 'no-store');
    return c.json(session, 200);
  });

  routes.post('/workout-sessions/:id/abandon', deps.authorize(), async (c) => {
    const userId = c.get('user').id;
    const session = await deps.workoutSessions.abandon({
      accessToken: c.get('accessToken'),
      userId,
      id: readIdParam(c),
    });
    if (!session) throw new AppError('NOT_FOUND');

    deps.logger.info('Workout session abandoned', {
      requestId: c.get('requestId'),
      userId,
      sessionId: session.id,
    });
    c.header('Cache-Control', 'no-store');
    return c.json(session, 200);
  });

  routes.get('/me/workout-sessions', deps.authorize(), async (c) => {
    const query = readQuery(c, workoutHistoryQuerySchema);
    const { sessions, total } = await deps.workoutSessions.list({
      accessToken: c.get('accessToken'),
      userId: c.get('user').id,
      status: query.status === 'all' ? undefined : query.status,
      page: { limit: query.limit, offset: query.offset },
    });
    c.header('Cache-Control', 'no-store');
    const body: WorkoutSessionList = {
      sessions,
      page: { total, limit: query.limit, offset: query.offset },
    };
    return c.json(body, 200);
  });

  routes.get('/me/workout-history', deps.authorize(), async (c) => {
    const { from, to, limit, offset } = readQuery(
      c,
      completedWorkoutsQuerySchema,
    );
    const scope = {
      accessToken: c.get('accessToken'),
      userId: c.get('user').id,
    };
    const { timeZone } = await deps.readSettings(scope);
    const { sessions, total } = await deps.workoutSessions.listCompleted({
      ...scope,
      from: from ? startOfDay(from, timeZone) : undefined,
      before: to ? startOfDay(addDays(to, 1), timeZone) : undefined,
      page: { limit, offset },
    });

    c.header('Cache-Control', 'no-store');
    const body: CompletedWorkoutList = {
      workouts: sessions.flatMap(
        (session) => toCompletedWorkout(session, timeZone) ?? [],
      ),
      timeZone,
      page: { total, limit, offset },
    };
    return c.json(body, 200);
  });

  return routes;
}
