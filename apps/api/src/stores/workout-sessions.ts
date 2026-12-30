import { AppError, validationError } from '@dewem/utils';
import type { Tables } from '@dewem/database/types';
import type {
  WorkoutSession,
  WorkoutSessionExercise,
  WorkoutSessionStatus,
  WorkoutSessionSummary,
} from '@dewem/validators';
import {
  createUserClientFactory,
  databaseError,
  PG_ERROR,
  type SupabaseConfig,
  type UserScope,
} from '../lib/supabase';

export type WorkoutHistoryPage = { limit: number; offset: number };

export type WorkoutSessionStore = {
  /**
   * Starts a session for a published routine, or returns the one already in progress for
   * that routine (`created: false`). `null` if the routine does not exist or is not
   * published.
   */
  start(
    scope: UserScope & { routineId: string },
  ): Promise<{ session: WorkoutSession; created: boolean } | null>;
  /** The caller's own session, or `null`. Other users' sessions are never visible. */
  get(scope: UserScope & { id: string }): Promise<WorkoutSession | null>;
  /**
   * Records how many sets of an exercise are done. `null` if the session or exercise does
   * not exist. Throws `CONFLICT` if the session has ended and `VALIDATION_FAILED` if the
   * sets exceed the exercise's target.
   */
  recordProgress(
    scope: UserScope & { id: string; position: number; completedSets: number },
  ): Promise<WorkoutSession | null>;
  /**
   * Completes a session in one transaction. `null` if it does not exist. Throws `CONFLICT`
   * if it is not in progress or an exercise is unfinished; the session then stays as it was.
   */
  complete(scope: UserScope & { id: string }): Promise<WorkoutSession | null>;
  /** Abandons a session in progress. `null` if it does not exist; `CONFLICT` if it ended. */
  abandon(scope: UserScope & { id: string }): Promise<WorkoutSession | null>;
  /** The caller's sessions, newest started first, optionally of one status. */
  list(
    scope: UserScope & {
      status?: WorkoutSessionStatus;
      page: WorkoutHistoryPage;
    },
  ): Promise<{ sessions: WorkoutSessionSummary[]; total: number }>;
  /**
   * The caller's completed sessions with their exercises, latest completed first. `from` is
   * the first moment to include and `before` the first one to leave out.
   */
  listCompleted(
    scope: UserScope & {
      from?: Date;
      before?: Date;
      page: WorkoutHistoryPage;
    },
  ): Promise<{ sessions: WorkoutSession[]; total: number }>;
};

export const WORKOUT_SESSION_MESSAGES = {
  ended: 'This workout has already ended.',
  unfinished: 'Finish every exercise before completing the workout.',
} as const;

type ProgressColumns = Pick<
  Tables<'workout_session_exercises'>,
  'position' | 'target_sets' | 'completed_sets' | 'completed_at'
>;
type SessionRow = Tables<'workout_sessions'> & {
  workout_session_exercises: ProgressColumns[];
};

const SESSION_COLUMNS =
  '*, workout_session_exercises(position, target_sets, completed_sets, completed_at)';
const SUMMARY_COLUMNS =
  'id, routine_id, routine_title, status, started_at, completed_at, abandoned_at, updated_at, exercises, workout_session_exercises(completed_at)';

const toIso = (value: string) => new Date(value).toISOString();
const toIsoOrNull = (value: string | null) => (value ? toIso(value) : null);

type SnapshotExercise = {
  name: string;
  sets: number;
  reps?: number;
  durationSeconds?: number;
  restSeconds?: number;
  notes?: string;
};

/** The exercise snapshot taken at start; an unreadable one reads as no exercises. */
function snapshotOf(row: Pick<Tables<'workout_sessions'>, 'exercises'>) {
  return Array.isArray(row.exercises)
    ? (row.exercises as unknown as SnapshotExercise[])
    : [];
}

function toExercises(row: SessionRow): WorkoutSessionExercise[] {
  const progress = new Map(
    row.workout_session_exercises.map((item) => [item.position, item]),
  );
  return snapshotOf(row).map((exercise, index) => {
    const position = index + 1;
    const done = progress.get(position);
    return {
      position,
      name: exercise.name,
      sets: exercise.sets,
      // Optional fields that are not set stay absent, like the routine detail.
      ...(exercise.reps !== undefined && { reps: exercise.reps }),
      ...(exercise.durationSeconds !== undefined && {
        durationSeconds: exercise.durationSeconds,
      }),
      ...(exercise.restSeconds !== undefined && {
        restSeconds: exercise.restSeconds,
      }),
      ...(exercise.notes !== undefined && { notes: exercise.notes }),
      completedSets: done?.completed_sets ?? 0,
      completedAt: toIsoOrNull(done?.completed_at ?? null),
    };
  });
}

function toSession(row: SessionRow): WorkoutSession {
  return {
    id: row.id,
    routineId: row.routine_id,
    routineTitle: row.routine_title,
    status: row.status,
    startedAt: toIso(row.started_at),
    completedAt: toIsoOrNull(row.completed_at),
    abandonedAt: toIsoOrNull(row.abandoned_at),
    updatedAt: toIso(row.updated_at),
    exercises: toExercises(row),
  };
}

function toSummary(
  row: Omit<SessionRow, 'workout_session_exercises'> & {
    workout_session_exercises: Pick<ProgressColumns, 'completed_at'>[];
  },
): WorkoutSessionSummary {
  return {
    id: row.id,
    routineId: row.routine_id,
    routineTitle: row.routine_title,
    status: row.status,
    startedAt: toIso(row.started_at),
    completedAt: toIsoOrNull(row.completed_at),
    abandonedAt: toIsoOrNull(row.abandoned_at),
    updatedAt: toIso(row.updated_at),
    exerciseCount: snapshotOf(row).length,
    completedExerciseCount: row.workout_session_exercises.filter(
      (item) => item.completed_at !== null,
    ).length,
  };
}

/**
 * PostgREST refuses an offset past the last row, which is just an empty page. Answers how
 * many rows there are, or throws if the error is something else.
 */
function totalPastLastRow(error: Parameters<typeof databaseError>[0]): number {
  if (error.code !== 'PGRST103') throw databaseError(error);
  return Number(/only (\d+) rows?/.exec(error.details ?? '')?.[1] ?? 0);
}

/**
 * Turns an error from a workout session function into the API's answer: a session that has
 * already ended or has unfinished exercises is a conflict, bad progress is a validation
 * error, and everything else keeps `databaseError`'s meaning. The functions' own messages
 * are written for people, so they are safe to return.
 */
function sessionFunctionError(
  error: Parameters<typeof databaseError>[0],
): AppError {
  if (error.code === PG_ERROR.wrongState) {
    return new AppError('CONFLICT', {
      message: /all exercises/.test(error.message)
        ? WORKOUT_SESSION_MESSAGES.unfinished
        : WORKOUT_SESSION_MESSAGES.ended,
      cause: error,
    });
  }
  if (error.code === PG_ERROR.invalidParameter) {
    return validationError([
      { path: ['completedSets'], message: error.message },
    ]);
  }
  return databaseError(error);
}

/**
 * Workout sessions, queried as the signed-in user. Every write goes through a database
 * function that takes the user from the access token, validates the transition and runs as
 * one transaction, so a failed save never leaves a session half-completed. Row-level
 * security limits reads to the caller's own rows; the user id is also passed explicitly.
 */
export function createSupabaseWorkoutSessionStore(
  config: SupabaseConfig,
): WorkoutSessionStore {
  const asUser = createUserClientFactory(config);

  async function read(
    { accessToken, userId }: UserScope,
    id: string,
  ): Promise<WorkoutSession | null> {
    const { data, error } = await asUser(accessToken)
      .from('workout_sessions')
      .select(SESSION_COLUMNS)
      .eq('id', id)
      .eq('user_id', userId)
      .order('position', {
        referencedTable: 'workout_session_exercises',
        ascending: true,
      })
      .maybeSingle();
    if (error) throw databaseError(error);
    return data ? toSession(data as unknown as SessionRow) : null;
  }

  /** The session after a function changed it. It must exist: the function just found it. */
  async function readChanged(scope: UserScope, id: string) {
    const session = await read(scope, id);
    if (!session) {
      throw new AppError('INTERNAL_ERROR', {
        cause: new Error('A workout session vanished after it was saved.'),
      });
    }
    return session;
  }

  async function findInProgress(
    { accessToken, userId }: UserScope,
    routineId: string,
  ): Promise<string | null> {
    const { data, error } = await asUser(accessToken)
      .from('workout_sessions')
      .select('id')
      .eq('user_id', userId)
      .eq('routine_id', routineId)
      .eq('status', 'in_progress')
      .maybeSingle();
    if (error) throw databaseError(error);
    return data?.id ?? null;
  }

  async function transition(
    scope: UserScope,
    id: string,
    name: 'complete_workout_session' | 'abandon_workout_session',
  ): Promise<WorkoutSession | null> {
    const { error } = await asUser(scope.accessToken).rpc(name, {
      target_session_id: id,
    });
    if (error) {
      if (error.code === PG_ERROR.noDataFound) return null;
      throw sessionFunctionError(error);
    }
    return readChanged(scope, id);
  }

  return {
    async start(scope) {
      const { routineId } = scope;
      const existing = await findInProgress(scope, routineId);
      if (existing) {
        return { session: await readChanged(scope, existing), created: false };
      }

      const { data, error } = await asUser(scope.accessToken).rpc(
        'start_workout_session',
        { target_routine_id: routineId },
      );
      if (error) {
        if (error.code === PG_ERROR.noDataFound) return null;
        if (error.code === PG_ERROR.uniqueViolation) {
          // A concurrent request started it first: answer with that one.
          const raced = await findInProgress(scope, routineId);
          if (raced) {
            return { session: await readChanged(scope, raced), created: false };
          }
        }
        throw databaseError(error);
      }
      return { session: await readChanged(scope, data.id), created: true };
    },

    get: (scope) => read(scope, scope.id),

    async recordProgress(scope) {
      const { error } = await asUser(scope.accessToken).rpc(
        'record_workout_progress',
        {
          target_session_id: scope.id,
          exercise_position: scope.position,
          sets_done: scope.completedSets,
        },
      );
      if (error) {
        if (error.code === PG_ERROR.noDataFound) return null;
        throw sessionFunctionError(error);
      }
      return readChanged(scope, scope.id);
    },

    complete: (scope) =>
      transition(scope, scope.id, 'complete_workout_session'),

    abandon: (scope) => transition(scope, scope.id, 'abandon_workout_session'),

    async list({ accessToken, userId, status, page }) {
      let query = asUser(accessToken)
        .from('workout_sessions')
        .select(SUMMARY_COLUMNS, { count: 'exact' })
        .eq('user_id', userId);
      if (status) query = query.eq('status', status);

      const { data, error, count } = await query
        .order('started_at', { ascending: false })
        .order('id', { ascending: false })
        .range(page.offset, page.offset + page.limit - 1);
      if (error) return { sessions: [], total: totalPastLastRow(error) };
      return {
        sessions: (data ?? []).map((row) =>
          toSummary(row as unknown as Parameters<typeof toSummary>[0]),
        ),
        total: count ?? data?.length ?? 0,
      };
    },

    async listCompleted({ accessToken, userId, from, before, page }) {
      let query = asUser(accessToken)
        .from('workout_sessions')
        .select(SESSION_COLUMNS, { count: 'exact' })
        .eq('user_id', userId)
        .eq('status', 'completed');
      if (from) query = query.gte('completed_at', from.toISOString());
      if (before) query = query.lt('completed_at', before.toISOString());

      const { data, error, count } = await query
        .order('completed_at', { ascending: false })
        .order('id', { ascending: false })
        .range(page.offset, page.offset + page.limit - 1);
      if (error) return { sessions: [], total: totalPastLastRow(error) };
      return {
        sessions: data.map((row) => toSession(row as unknown as SessionRow)),
        total: count ?? data.length,
      };
    },
  };
}
