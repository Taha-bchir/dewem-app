import { z } from 'zod';
import { routineExerciseDetailSchema } from './routines';

/** Matches the `public.workout_session_status` enum. */
export const WORKOUT_SESSION_STATUSES = [
  'in_progress',
  'completed',
  'abandoned',
] as const;
export const workoutSessionStatusSchema = z.enum(WORKOUT_SESSION_STATUSES, {
  error: 'Choose in_progress, completed or abandoned.',
});
export type WorkoutSessionStatus = z.infer<typeof workoutSessionStatusSchema>;

/** Starts a session for a published routine. The user always comes from the sign-in. */
export const startWorkoutSessionSchema = z.strictObject({
  routineId: z.uuid({ error: 'Enter the id of the routine to start.' }),
});
export type StartWorkoutSessionInput = z.infer<
  typeof startWorkoutSessionSchema
>;

/** Most sets one exercise can have (the routine limit). */
export const WORKOUT_MAX_SETS = 20;

/** How many sets of an exercise are done. The database also checks it against the target. */
export const recordProgressSchema = z.strictObject({
  completedSets: z
    .number({ error: 'Enter the number of completed sets.' })
    .int('Enter the completed sets as a whole number.')
    .min(0, 'Enter 0 or more.')
    .max(WORKOUT_MAX_SETS, `Enter ${WORKOUT_MAX_SETS} or fewer.`),
});
export type RecordProgressInput = z.infer<typeof recordProgressSchema>;

/** Position of an exercise in a session, counted from 1. */
export const exercisePositionSchema = z
  .string()
  .regex(/^\d+$/, 'Enter the exercise position as a whole number.')
  .transform(Number)
  .pipe(z.number().int().min(1).max(50));

export const WORKOUT_HISTORY_PAGE_SIZE_DEFAULT = 20;
export const WORKOUT_HISTORY_PAGE_SIZE_MAX = 50;
const WORKOUT_HISTORY_OFFSET_MAX = 10_000;

const queryNumber = (min: number, max: number, label: string) =>
  z
    .string()
    .regex(/^\d+$/, `Enter the ${label} as a whole number.`)
    .transform(Number)
    .pipe(
      z
        .number()
        .min(min, `Enter ${min} or more.`)
        .max(max, `Enter ${max} or fewer.`),
    );

/**
 * `GET /v1/me/workout-sessions`: the caller's sessions, newest first. `status` defaults to
 * `completed`, so abandoned and in-progress sessions never show up as finished workouts;
 * `status=all` lists every session. Unknown parameters are refused.
 */
export const workoutHistoryQuerySchema = z.strictObject({
  status: z
    .enum([...WORKOUT_SESSION_STATUSES, 'all'], {
      error: 'Choose in_progress, completed, abandoned or all.',
    })
    .default('completed'),
  limit: queryNumber(1, WORKOUT_HISTORY_PAGE_SIZE_MAX, 'page size').default(
    WORKOUT_HISTORY_PAGE_SIZE_DEFAULT,
  ),
  offset: queryNumber(0, WORKOUT_HISTORY_OFFSET_MAX, 'offset').default(0),
});
export type WorkoutHistoryQuery = z.infer<typeof workoutHistoryQuerySchema>;

const timestamp = z.iso.datetime({ offset: true });

/** One exercise of a session: the snapshot taken at start, plus its progress. */
export const workoutSessionExerciseSchema = routineExerciseDetailSchema.extend({
  completedSets: z.number().int().min(0),
  /** When the last target set was recorded; `null` while sets remain. */
  completedAt: timestamp.nullable(),
});
export type WorkoutSessionExercise = z.infer<
  typeof workoutSessionExerciseSchema
>;

/** A workout session with its exercises in routine order. */
export const workoutSessionSchema = z.object({
  id: z.uuid(),
  routineId: z.uuid(),
  routineTitle: z.string(),
  status: workoutSessionStatusSchema,
  startedAt: timestamp,
  /** Set if and only if the status is `completed`. */
  completedAt: timestamp.nullable(),
  /** Set if and only if the status is `abandoned`. */
  abandonedAt: timestamp.nullable(),
  updatedAt: timestamp,
  exercises: z.array(workoutSessionExerciseSchema),
});
export type WorkoutSession = z.infer<typeof workoutSessionSchema>;

/** A session in the history list: no exercise detail. */
export const workoutSessionSummarySchema = workoutSessionSchema
  .omit({ exercises: true })
  .extend({
    exerciseCount: z.number().int().min(0),
    completedExerciseCount: z.number().int().min(0),
  });
export type WorkoutSessionSummary = z.infer<typeof workoutSessionSummarySchema>;

export const workoutSessionListSchema = z.object({
  sessions: z.array(workoutSessionSummarySchema),
  page: z.object({
    total: z.number().int().min(0),
    limit: z.number().int(),
    offset: z.number().int(),
  }),
});
export type WorkoutSessionList = z.infer<typeof workoutSessionListSchema>;

const historyDateSchema = z.iso
  .date({ error: 'Enter the date as YYYY-MM-DD.', abort: true })
  .refine((date) => date >= '2000-01-01' && date < '3000-01-01', {
    error: 'Enter a date from 2000-01-01 on.',
  });

/**
 * `GET /v1/me/workout-history`: completed workouts only, latest first. `from` and `to` are
 * days in the user's own time zone, both included. Unknown parameters are refused, so a
 * `status` can never widen the history.
 */
export const completedWorkoutsQuerySchema = workoutHistoryQuerySchema
  .omit({ status: true })
  .extend({
    from: historyDateSchema.optional(),
    to: historyDateSchema.optional(),
  })
  .refine(({ from, to }) => !from || !to || from <= to, {
    path: ['to'],
    error: 'Enter an end date that is not before the start date.',
  });
export type CompletedWorkoutsQuery = z.infer<
  typeof completedWorkoutsQuerySchema
>;

/** A finished workout, with everything that was recorded for it. */
export const completedWorkoutSchema = workoutSessionSchema
  .omit({ status: true, abandonedAt: true })
  .extend({
    completedAt: timestamp,
    /** The day it was completed, in the user's own time zone. */
    completedOn: z.iso.date(),
  });
export type CompletedWorkout = z.infer<typeof completedWorkoutSchema>;

export const completedWorkoutListSchema = z.object({
  workouts: z.array(completedWorkoutSchema),
  /** The time zone `completedOn`, `from` and `to` refer to. */
  timeZone: z.string(),
  page: workoutSessionListSchema.shape.page,
});
export type CompletedWorkoutList = z.infer<typeof completedWorkoutListSchema>;
