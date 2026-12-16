import { createContextClient } from '@supabase/server/core';
import type { PostgrestError, SupabaseClient } from '@supabase/supabase-js';
import { AppError } from '@dewem/utils';
import type { Database } from '@dewem/database/types';
import type {
  ListRoutinesQuery,
  RoutineDetail,
  RoutineSummary,
} from '@dewem/validators';
import {
  toRoutineDetail,
  toRoutineSummary,
  type RoutineExerciseRow,
  type RoutineRow,
} from '../lib/routines';

export type RoutineUserScope = {
  accessToken: string;
};

export type RoutineListReader = (
  input: RoutineUserScope & { query: ListRoutinesQuery },
) => Promise<RoutineSummary[]>;

export type RoutineDetailReader = (
  input: RoutineUserScope & { routineId: string },
) => Promise<RoutineDetail | null>;

export type RoutineStoreConfig = {
  url?: string;
  publishableKey?: string;
};

const ROUTINE_COLUMNS =
  'id, slug, title, summary, goal, level, focus_area, estimated_minutes, equipment_required, coach_note, status, published_at';

const ROUTINE_EXERCISE_COLUMNS = `
  id,
  routine_id,
  exercise_id,
  sort_order,
  sets,
  reps,
  duration_seconds,
  rest_seconds,
  tempo,
  prescription_notes,
  exercise:exercises (
    id,
    slug,
    name,
    summary,
    primary_muscle,
    secondary_muscles,
    equipment,
    difficulty,
    instructions,
    safety_notes,
    status
  )
`;

function dbUnavailable(error: PostgrestError): AppError {
  return new AppError('SERVICE_UNAVAILABLE', { cause: error });
}

/**
 * Reads published routines and their ordered exercises as the signed-in user.
 * Enforces `status = 'published'` in every query in addition to Postgres RLS.
 */
export function createSupabaseRoutineStore(config: RoutineStoreConfig): {
  listPublished: RoutineListReader;
  getPublishedById: RoutineDetailReader;
} {
  function asUser(accessToken: string): SupabaseClient<Database> {
    if (!config.url || !config.publishableKey) {
      throw new AppError('SERVICE_UNAVAILABLE', {
        cause: new Error(
          'SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY is not set.',
        ),
      });
    }

    return createContextClient<Database>({
      auth: { token: accessToken },
      env: {
        url: config.url,
        publishableKeys: { default: config.publishableKey },
      },
    });
  }

  return {
    async listPublished({ accessToken, query }) {
      const client = asUser(accessToken);

      let request = client
        .from('routines')
        .select(
          `${ROUTINE_COLUMNS}, routine_exercises ( id, exercise:exercises ( status ) )`,
        )
        .eq('status', 'published')
        .order('published_at', { ascending: false, nullsFirst: false })
        .order('title', { ascending: true });

      if (query.level) {
        request = request.eq('level', query.level);
      }

      if (query.focus) {
        request = request.ilike('focus_area', `%${query.focus}%`);
      }

      const { data, error } = await request;

      if (error) {
        throw dbUnavailable(error);
      }

      type ListedRow = RoutineRow & {
        routine_exercises?: Array<{
          id: string;
          exercise: { status: Database['public']['Enums']['content_status'] } | null;
        }> | null;
      };

      const rows = (data ?? []) as unknown as ListedRow[];
      const term = query.q?.toLowerCase();

      return rows
        .filter((row) => row.status === 'published')
        .filter((row) => {
          if (!term) return true;
          const haystack = [row.title, row.summary, row.goal, row.focus_area]
            .filter((part): part is string => Boolean(part))
            .join(' ')
            .toLowerCase();
          return haystack.includes(term);
        })
        .map((row) => {
          const publishedSteps = (row.routine_exercises ?? []).filter(
            (step) => step.exercise?.status === 'published',
          ).length;
          return toRoutineSummary(row, publishedSteps);
        });
    },

    async getPublishedById({ accessToken, routineId }) {
      const client = asUser(accessToken);

      const { data: routineRow, error: routineError } = await client
        .from('routines')
        .select(ROUTINE_COLUMNS)
        .eq('id', routineId)
        .eq('status', 'published')
        .maybeSingle();

      if (routineError) {
        throw dbUnavailable(routineError);
      }

      if (!routineRow || routineRow.status !== 'published') {
        return null;
      }

      const { data: stepRows, error: stepsError } = await client
        .from('routine_exercises')
        .select(ROUTINE_EXERCISE_COLUMNS)
        .eq('routine_id', routineId)
        .order('sort_order', { ascending: true });

      if (stepsError) {
        throw dbUnavailable(stepsError);
      }

      return toRoutineDetail(
        routineRow as unknown as RoutineRow,
        (stepRows ?? []) as unknown as RoutineExerciseRow[],
      );
    },
  };
}
