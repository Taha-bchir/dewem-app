import { z } from 'zod';

export const contentStatusValues = ['draft', 'published', 'archived'] as const;
export const difficultyLevelValues = ['beginner', 'intermediate', 'advanced'] as const;

export const contentStatusSchema = z.enum(contentStatusValues);
export const difficultyLevelSchema = z.enum(difficultyLevelValues);

export const routineExerciseSchema = z.strictObject({
  id: z.uuid(),
  exerciseId: z.uuid(),
  slug: z.string().min(1),
  name: z.string().min(1),
  summary: z.string().nullable(),
  primaryMuscle: z.string().min(1),
  secondaryMuscles: z.array(z.string()),
  equipment: z.string().min(1),
  difficulty: difficultyLevelSchema,
  instructions: z.array(z.string()),
  safetyNotes: z.string().nullable(),
  sortOrder: z.number().int().min(1),
  sets: z.number().int().min(1).nullable(),
  reps: z.string().nullable(),
  durationSeconds: z.number().int().min(1).nullable(),
  restSeconds: z.number().int().min(0).nullable(),
  tempo: z.string().nullable(),
  prescriptionNotes: z.string().nullable(),
});

export const routineSummarySchema = z.strictObject({
  id: z.uuid(),
  slug: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().nullable(),
  goal: z.string().nullable(),
  level: difficultyLevelSchema,
  focusArea: z.string().nullable(),
  estimatedMinutes: z.number().int().min(1).nullable(),
  equipmentRequired: z.array(z.string()),
  exerciseCount: z.number().int().min(0),
  status: z.literal('published'),
  publishedAt: z.iso.datetime({ offset: true }).nullable(),
});

export const routineDetailSchema = z.strictObject({
  ...routineSummarySchema.shape,
  coachNote: z.string().nullable(),
  exercises: z.array(routineExerciseSchema),
});

export const listRoutinesQuerySchema = z.strictObject({
  level: difficultyLevelSchema.optional(),
  focus: z.string().trim().min(1).max(60).optional(),
  q: z.string().trim().min(1).max(80).optional(),
});

export const routineIdParamSchema = z.strictObject({
  routineId: z.uuid(),
});

export const routineListResponseSchema = z.strictObject({
  routines: z.array(routineSummarySchema),
});

export const routineDetailResponseSchema = z.strictObject({
  routine: routineDetailSchema,
});

export type ContentStatus = z.infer<typeof contentStatusSchema>;
export type DifficultyLevel = z.infer<typeof difficultyLevelSchema>;
export type RoutineExercise = z.infer<typeof routineExerciseSchema>;
export type RoutineSummary = z.infer<typeof routineSummarySchema>;
export type RoutineDetail = z.infer<typeof routineDetailSchema>;
export type ListRoutinesQuery = z.infer<typeof listRoutinesQuerySchema>;
export type RoutineListResponse = z.infer<typeof routineListResponseSchema>;
export type RoutineDetailResponse = z.infer<typeof routineDetailResponseSchema>;
