import {
  routineDetailResponseSchema,
  routineListResponseSchema,
  type DifficultyLevel,
  type RoutineDetail,
  type RoutineExercise,
  type RoutineSummary,
} from '@dewem/validators';
import { parseApiResponse, requestApi } from '@/lib/api-request';

export type RoutineFilterParams = {
  level?: DifficultyLevel;
  focus?: string;
  q?: string;
};

export type PrescriptionItem = {
  label: string;
  value: string;
};

export async function fetchPublishedRoutines(
  filters: RoutineFilterParams = {},
): Promise<RoutineSummary[]> {
  const search = new URLSearchParams();
  if (filters.level) search.set('level', filters.level);
  if (filters.focus?.trim()) search.set('focus', filters.focus.trim());
  if (filters.q?.trim()) search.set('q', filters.q.trim());

  const queryString = search.toString();
  const path = queryString ? `/v1/routines?${queryString}` : '/v1/routines';

  const { response, payload } = await requestApi(path, {
    method: 'GET',
    retryOnExpiredSession: true,
  });

  const data = parseApiResponse(
    routineListResponseSchema,
    payload,
    response.status,
    'Unable to load published routines.',
  );

  // Defense-in-depth client guard: only published routines may ever render.
  return data.routines.filter((routine) => routine.status === 'published');
}

export async function fetchPublishedRoutineDetail(
  routineId: string,
): Promise<RoutineDetail | null> {
  const { response, payload } = await requestApi(
    `/v1/routines/${encodeURIComponent(routineId)}`,
    {
      method: 'GET',
      retryOnExpiredSession: true,
    },
  );

  const data = parseApiResponse(
    routineDetailResponseSchema,
    payload,
    response.status,
    'Unable to load routine details.',
  );

  if (data.routine.status !== 'published') {
    return null;
  }

  return {
    ...data.routine,
    exercises: [...data.routine.exercises].sort(
      (a, b) => a.sortOrder - b.sortOrder,
    ),
  };
}

export function formatSecondsCompact(seconds: number): string {
  if (seconds < 60) {
    return `${seconds}s`;
  }
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;
  return remaining === 0 ? `${minutes}m` : `${minutes}m ${remaining}s`;
}

export function getPrescriptionItems(
  exercise: RoutineExercise,
): PrescriptionItem[] {
  const items: PrescriptionItem[] = [];

  if (exercise.sets !== null) {
    items.push({ label: 'Sets', value: String(exercise.sets) });
  }
  if (exercise.reps !== null) {
    items.push({ label: 'Reps', value: exercise.reps });
  }
  if (exercise.durationSeconds !== null) {
    items.push({
      label: 'Duration',
      value: formatSecondsCompact(exercise.durationSeconds),
    });
  }
  if (exercise.restSeconds !== null) {
    items.push({
      label: 'Rest',
      value:
        exercise.restSeconds === 0
          ? 'No rest'
          : formatSecondsCompact(exercise.restSeconds),
    });
  }
  if (exercise.tempo !== null) {
    items.push({ label: 'Tempo', value: exercise.tempo });
  }

  return items;
}

export function formatLevelLabel(level: DifficultyLevel): string {
  if (level === 'beginner') return 'Beginner';
  if (level === 'intermediate') return 'Intermediate';
  return 'Advanced';
}
