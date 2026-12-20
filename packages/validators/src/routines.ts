import { z } from 'zod';
import { fitnessGoalSchema } from './fitness-goals';

/** Matches the `public.routine_status` enum. */
export const ROUTINE_STATUSES = ['draft', 'published'] as const;
export const routineStatusSchema = z.enum(ROUTINE_STATUSES);
export type RoutineStatus = z.infer<typeof routineStatusSchema>;

/** Matches the `public.training_level` enum. */
export const TRAINING_LEVELS = [
  'beginner',
  'intermediate',
  'advanced',
] as const;
export const trainingLevelSchema = z.enum(TRAINING_LEVELS, {
  error: 'Choose beginner, intermediate or advanced.',
});
export type TrainingLevel = z.infer<typeof trainingLevelSchema>;

/** Matches the `routines_equipment_allowed` check. `none` means no equipment is needed. */
export const EQUIPMENT = [
  'none',
  'dumbbells',
  'kettlebell',
  'resistance_band',
  'barbell',
  'pull_up_bar',
  'bench',
  'mat',
] as const;
export const equipmentSchema = z.enum(EQUIPMENT, {
  error: 'Choose a supported piece of equipment.',
});
export type Equipment = z.infer<typeof equipmentSchema>;

const wholeNumber = (min: number, max: number, label: string) =>
  z
    .number({ error: `Enter the ${label}.` })
    .int(`Enter the ${label} as a whole number.`)
    .min(min, `Enter ${min} or more.`)
    .max(max, `Enter ${max} or fewer.`);

/** One exercise in a routine. It is done for a number of reps, for a time, or both. */
export const routineExerciseSchema = z
  .strictObject({
    name: z
      .string({ error: 'Enter the exercise name.' })
      .trim()
      .min(1, 'Enter the exercise name.')
      .max(100, 'Use 100 characters or fewer.'),
    sets: wholeNumber(1, 20, 'number of sets'),
    reps: wholeNumber(1, 100, 'number of reps').optional(),
    durationSeconds: wholeNumber(5, 3600, 'duration').optional(),
    restSeconds: wholeNumber(0, 600, 'rest time').optional(),
    notes: z
      .string()
      .trim()
      .max(500, 'Use 500 characters or fewer.')
      .optional(),
  })
  .refine((e) => e.reps !== undefined || e.durationSeconds !== undefined, {
    message: 'Enter reps, a duration, or both.',
    path: ['reps'],
  });
export type RoutineExercise = z.infer<typeof routineExerciseSchema>;

/** Same limits as the `routines_*` constraints. Every field is required. */
const routineFields = {
  title: z
    .string({ error: 'Enter a title.' })
    .trim()
    .min(1, 'Enter a title.')
    .max(120, 'Use 120 characters or fewer.'),
  description: z
    .string({ error: 'Enter a description.' })
    .trim()
    .min(1, 'Enter a description.')
    .max(2000, 'Use 2000 characters or fewer.'),
  level: trainingLevelSchema,
  goal: fitnessGoalSchema,
  durationMinutes: wholeNumber(5, 240, 'duration in minutes'),
  exercises: z
    .array(routineExerciseSchema, { error: 'Add at least one exercise.' })
    .min(1, 'Add at least one exercise.')
    .max(50, 'Use 50 exercises or fewer.'),
  equipment: z
    .array(equipmentSchema, { error: 'Choose the equipment needed.' })
    .refine((items) => new Set(items).size === items.length, {
      message: 'List each piece of equipment once.',
    })
    .refine((items) => !items.includes('none') || items.length === 1, {
      message: 'Choose "none" on its own, or list the equipment needed.',
    }),
};

/** Creates a draft routine. Status is never accepted: new routines start as drafts. */
export const createRoutineSchema = z.strictObject({
  ...routineFields,
  equipment: routineFields.equipment.default([]),
});
export type CreateRoutineInput = z.infer<typeof createRoutineSchema>;

/** Changes some fields of a routine. Publication has its own endpoints. */
export const updateRoutineSchema = z
  .strictObject(routineFields)
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, {
    message: 'Change at least one field.',
  });
export type UpdateRoutineInput = z.infer<typeof updateRoutineSchema>;

/** A routine as the API returns it. */
export const routineSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  description: z.string(),
  level: trainingLevelSchema,
  goal: fitnessGoalSchema,
  durationMinutes: z.number().int(),
  exercises: z.array(routineExerciseSchema),
  equipment: z.array(equipmentSchema),
  status: routineStatusSchema,
  publishedAt: z.iso.datetime({ offset: true }).nullable(),
  createdAt: z.iso.datetime({ offset: true }),
  updatedAt: z.iso.datetime({ offset: true }),
});
export type Routine = z.infer<typeof routineSchema>;

export const adminRoutineListQuerySchema = z.strictObject({
  status: routineStatusSchema.optional(),
});

/** Filters for the member library. `forMyGoals=true` keeps routines for the caller's goals. */
export const routineLibraryQuerySchema = z.strictObject({
  goal: fitnessGoalSchema.optional(),
  level: trainingLevelSchema.optional(),
  forMyGoals: z.enum(['true', 'false']).optional(),
});
export type RoutineLibraryQuery = z.infer<typeof routineLibraryQuerySchema>;
