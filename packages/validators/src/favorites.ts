import { z } from 'zod';
import { fitnessGoalSchema } from './fitness-goals';
import { equipmentSchema, trainingLevelSchema } from './routines';

/**
 * A favorited routine as `GET /v1/me/favorite-routines` returns it: the routine library's
 * summary, without the exercise list.
 */
export const favoriteRoutineSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  description: z.string(),
  goal: fitnessGoalSchema,
  level: trainingLevelSchema,
  durationMinutes: z.number().int(),
  equipment: z.array(equipmentSchema),
  exerciseCount: z.number().int().min(0),
  publishedAt: z.string().nullable(),
});
export type FavoriteRoutine = z.infer<typeof favoriteRoutineSchema>;

/** The signed-in user's saved routines, newest favorite first. */
export const favoriteRoutinesSchema = z.object({
  routines: z.array(favoriteRoutineSchema),
});
export type FavoriteRoutines = z.infer<typeof favoriteRoutinesSchema>;
