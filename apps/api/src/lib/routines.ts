import type { Enums, Tables } from '@dewem/database/types';
import {
  difficultyLevelSchema,
  type ContentStatus,
  type DifficultyLevel,
  type RoutineDetail,
  type RoutineExercise,
  type RoutineSummary,
} from '@dewem/validators';

// Fails to compile if the database content_status enum and validator drift apart.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const contentStatusesMatch: Same<Enums<'content_status'>, ContentStatus> = true;
void contentStatusesMatch;

export type ExerciseRow = Pick<
  Tables<'exercises'>,
  | 'id'
  | 'slug'
  | 'name'
  | 'summary'
  | 'primary_muscle'
  | 'secondary_muscles'
  | 'equipment'
  | 'difficulty'
  | 'instructions'
  | 'safety_notes'
  | 'status'
>;

export type RoutineRow = Omit<
  Tables<'routines'>,
  'created_at' | 'updated_at'
> & {
  published_at: string | Date | null;
};

export type RoutineExerciseRow = Pick<
  Tables<'routine_exercises'>,
  | 'id'
  | 'routine_id'
  | 'exercise_id'
  | 'sort_order'
  | 'sets'
  | 'reps'
  | 'duration_seconds'
  | 'rest_seconds'
  | 'tempo'
  | 'prescription_notes'
> & {
  exercise: ExerciseRow | null;
};

const toOptionalIsoString = (value: string | Date | null) =>
  value ? new Date(value).toISOString() : null;

const normalizeDifficulty = (value: string): DifficultyLevel => {
  const parsed = difficultyLevelSchema.safeParse(value);
  return parsed.success ? parsed.data : 'beginner';
};

/** Maps a published database routine row into the API contract's summary shape. */
export function toRoutineSummary(
  row: RoutineRow,
  exerciseCount: number,
): RoutineSummary {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    goal: row.goal,
    level: normalizeDifficulty(row.level),
    focusArea: row.focus_area,
    estimatedMinutes: row.estimated_minutes,
    equipmentRequired: row.equipment_required ?? [],
    exerciseCount,
    status: 'published',
    publishedAt: toOptionalIsoString(row.published_at),
  };
}

/** Maps a joined routine_exercise + exercise row into an ordered routine step. */
export function toRoutineExercise(
  row: RoutineExerciseRow,
): RoutineExercise | null {
  if (!row.exercise || row.exercise.status !== 'published') {
    return null;
  }

  return {
    id: row.id,
    exerciseId: row.exercise.id,
    slug: row.exercise.slug,
    name: row.exercise.name,
    summary: row.exercise.summary,
    primaryMuscle: row.exercise.primary_muscle,
    secondaryMuscles: row.exercise.secondary_muscles ?? [],
    equipment: row.exercise.equipment,
    difficulty: normalizeDifficulty(row.exercise.difficulty),
    instructions: (row.exercise.instructions ?? []).filter(
      (step) => step.trim().length > 0,
    ),
    safetyNotes: row.exercise.safety_notes?.trim()
      ? row.exercise.safety_notes
      : null,
    sortOrder: row.sort_order,
    sets: row.sets,
    reps: row.reps?.trim() ? row.reps : null,
    durationSeconds: row.duration_seconds,
    restSeconds: row.rest_seconds,
    tempo: row.tempo?.trim() ? row.tempo : null,
    prescriptionNotes: row.prescription_notes?.trim()
      ? row.prescription_notes
      : null,
  };
}

/**
 * Converts a published routine row and its joined exercises into a full routine detail,
 * sorting exercises strictly in their intended `sortOrder` ascending sequence.
 */
export function toRoutineDetail(
  row: RoutineRow,
  rows: readonly RoutineExerciseRow[],
): RoutineDetail {
  const exercises = rows
    .map(toRoutineExercise)
    .filter((item): item is RoutineExercise => item !== null)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return {
    ...toRoutineSummary(row, exercises.length),
    coachNote: row.coach_note?.trim() ? row.coach_note : null,
    exercises,
  };
}
