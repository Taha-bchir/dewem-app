import { AppError } from '@dewem/utils';
import type { Tables, TablesUpdate } from '@dewem/database/types';
import type {
  CreateRoutineInput,
  Equipment,
  FitnessGoal,
  Routine,
  RoutineDetail,
  RoutineExercise,
  RoutineSummary,
  RoutineStatus,
  TrainingLevel,
  UpdateRoutineInput,
} from '@dewem/validators';
import {
  createUserClientFactory,
  databaseError,
  PG_ERROR,
  type SupabaseConfig,
  type UserScope,
} from '../lib/supabase';

type Caller = { accessToken: string };

export type RoutineLibraryFilters = {
  /** Text matched against title and description, case-insensitively. */
  q?: string;
  goal?: FitnessGoal;
  level?: TrainingLevel;
  /** Keeps routines for any of these goals. */
  goals?: FitnessGoal[];
  /** Inclusive, in minutes. */
  minDuration?: number;
  maxDuration?: number;
  /**
   * Keeps routines that list equipment and need nothing outside this set. `none` routines
   * always match.
   */
  equipment?: Equipment[];
};

export type RoutinePage = { limit: number; offset: number };

export type RoutineLibraryResult = {
  routines: RoutineSummary[];
  /** Routines matching the filters, across all pages. */
  total: number;
};

export type RoutineStore = {
  /**
   * The member library: published routines only, as summaries, newest published first
   * (ties by id). Filters combine with AND.
   */
  listPublished(
    caller: Caller & { filters?: RoutineLibraryFilters; page: RoutinePage },
  ): Promise<RoutineLibraryResult>;
  /** One published routine, or `null` if it does not exist or is not published. */
  getPublished(caller: Caller & { id: string }): Promise<Routine | null>;
  /** Admin: every routine, drafts included, most recently changed first. */
  list(caller: Caller & { status?: RoutineStatus }): Promise<Routine[]>;
  /** Admin: one routine in any state, or `null`. */
  get(caller: Caller & { id: string }): Promise<Routine | null>;
  /** Admin: creates a draft routine. */
  create(scope: UserScope & { input: CreateRoutineInput }): Promise<Routine>;
  /** Admin: changes fields of a routine. `null` if there is no such routine. */
  update(
    scope: UserScope & { id: string; changes: UpdateRoutineInput },
  ): Promise<Routine | null>;
  /** Admin: publishes or unpublishes a routine. `null` if there is no such routine. */
  setStatus(
    scope: UserScope & { id: string; status: RoutineStatus },
  ): Promise<Routine | null>;
};

type RoutineRow = Tables<'routines'>;

const toIso = (value: string) => new Date(value).toISOString();

export function toRoutine(row: RoutineRow): Routine {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    level: row.level,
    goal: row.goal,
    durationMinutes: row.duration_minutes,
    // Validated by the API on every write.
    exercises: row.exercises as RoutineExercise[],
    equipment: row.equipment,
    status: row.status,
    publishedAt: row.published_at ? toIso(row.published_at) : null,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

const SUMMARY_COLUMNS =
  'id, title, description, goal, level, duration_minutes, equipment, exercises, published_at';

type SummaryRow = Pick<
  RoutineRow,
  | 'id'
  | 'title'
  | 'description'
  | 'goal'
  | 'level'
  | 'duration_minutes'
  | 'equipment'
  | 'exercises'
  | 'published_at'
>;

export function toRoutineSummary(row: SummaryRow): RoutineSummary {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    goal: row.goal,
    level: row.level,
    durationMinutes: row.duration_minutes,
    equipment: row.equipment,
    exerciseCount: Array.isArray(row.exercises) ? row.exercises.length : 0,
    // Only published rows are read, and those always have a publication time.
    publishedAt: toIso(row.published_at ?? new Date(0).toISOString()),
  };
}

/**
 * A published routine for the detail view: exercises in stored order with a 1-based
 * `position`, and optional exercise fields that are absent left out rather than filled in.
 */
export function toRoutineDetail(routine: Routine): RoutineDetail {
  const { status, exercises, publishedAt, ...rest } = routine;
  void status;
  return {
    ...rest,
    publishedAt: publishedAt ?? routine.updatedAt,
    exercises: exercises.map((exercise, index) => ({
      position: index + 1,
      name: exercise.name,
      sets: exercise.sets,
      ...(exercise.reps != null && { reps: exercise.reps }),
      ...(exercise.durationSeconds != null && {
        durationSeconds: exercise.durationSeconds,
      }),
      ...(exercise.restSeconds != null && {
        restSeconds: exercise.restSeconds,
      }),
      ...(exercise.notes ? { notes: exercise.notes } : {}),
    })),
  };
}

/**
 * Builds the PostgREST `or` filter that matches `q` in the title or description. The text is
 * a literal: LIKE wildcards (`%`, `_`, `\`) are escaped, `*` (which PostgREST rewrites to `%`)
 * becomes the single-character wildcard `_`, and the value is double-quoted so commas and
 * parentheses cannot end it early.
 */
export function buildSearchFilter(q: string): string {
  const like = `%${q.replace(/[\\%_]/g, '\\$&').replace(/\*/g, '_')}%`;
  const quoted = `"${like.replace(/[\\"]/g, '\\$&')}"`;
  return `title.ilike.${quoted},description.ilike.${quoted}`;
}

function toColumns(
  input: UpdateRoutineInput,
): Omit<TablesUpdate<'routines'>, 'status' | 'published_at'> {
  return {
    ...(input.title !== undefined && { title: input.title }),
    ...(input.description !== undefined && {
      description: input.description,
    }),
    ...(input.level !== undefined && { level: input.level }),
    ...(input.goal !== undefined && { goal: input.goal }),
    ...(input.durationMinutes !== undefined && {
      duration_minutes: input.durationMinutes,
    }),
    ...(input.exercises !== undefined && { exercises: input.exercises }),
    ...(input.equipment !== undefined && { equipment: input.equipment }),
  };
}

/** A check constraint refused the row: the API's own validation should have caught it. */
function writeError(error: Parameters<typeof databaseError>[0]) {
  if (error.code === PG_ERROR.checkViolation) {
    return new AppError('VALIDATION_FAILED', { cause: error });
  }
  return databaseError(error);
}

/**
 * Routines, queried as the signed-in user. Row-level security shows non-admins published
 * routines only and lets only admins write; the library queries also filter on status, so
 * an admin browsing the library never sees drafts either.
 */
export function createSupabaseRoutineStore(
  config: SupabaseConfig,
): RoutineStore {
  const asUser = createUserClientFactory(config);

  return {
    async listPublished({ accessToken, filters = {}, page }) {
      let query = asUser(accessToken)
        .from('routines')
        .select(SUMMARY_COLUMNS, { count: 'exact' })
        .eq('status', 'published')
        .order('published_at', { ascending: false })
        .order('id', { ascending: true });
      if (filters.q) query = query.or(buildSearchFilter(filters.q));
      if (filters.goal) query = query.eq('goal', filters.goal);
      if (filters.level) query = query.eq('level', filters.level);
      if (filters.goals) query = query.in('goal', filters.goals);
      if (filters.minDuration !== undefined) {
        query = query.gte('duration_minutes', filters.minDuration);
      }
      if (filters.maxDuration !== undefined) {
        query = query.lte('duration_minutes', filters.maxDuration);
      }
      if (filters.equipment) {
        const allowed = [...new Set([...filters.equipment, 'none' as const])];
        query = query
          .overlaps('equipment', allowed)
          .containedBy('equipment', allowed);
      }

      const { data, error, count } = await query.range(
        page.offset,
        page.offset + page.limit - 1,
      );
      if (error) {
        // PostgREST refuses an offset past the last row: that is just an empty page.
        if (error.code === 'PGRST103') {
          const total = /only (\d+) rows?/.exec(error.details ?? '')?.[1];
          return { routines: [], total: total ? Number(total) : 0 };
        }
        throw databaseError(error);
      }
      return {
        routines: (data ?? []).map(toRoutineSummary),
        total: count ?? data?.length ?? 0,
      };
    },

    async getPublished({ accessToken, id }) {
      const { data, error } = await asUser(accessToken)
        .from('routines')
        .select('*')
        .eq('id', id)
        .eq('status', 'published')
        .maybeSingle();
      if (error) throw databaseError(error);
      return data ? toRoutine(data) : null;
    },

    async list({ accessToken, status }) {
      let query = asUser(accessToken)
        .from('routines')
        .select('*')
        .order('updated_at', { ascending: false });
      if (status) query = query.eq('status', status);

      const { data, error } = await query;
      if (error) throw databaseError(error);
      return (data ?? []).map(toRoutine);
    },

    async get({ accessToken, id }) {
      const { data, error } = await asUser(accessToken)
        .from('routines')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error) throw databaseError(error);
      return data ? toRoutine(data) : null;
    },

    async create({ accessToken, userId, input }) {
      const { data, error } = await asUser(accessToken)
        .from('routines')
        .insert({
          title: input.title,
          description: input.description,
          level: input.level,
          goal: input.goal,
          duration_minutes: input.durationMinutes,
          exercises: input.exercises,
          equipment: input.equipment,
          created_by: userId,
          updated_by: userId,
        })
        .select('*')
        .single();
      if (error) throw writeError(error);
      return toRoutine(data);
    },

    async update({ accessToken, userId, id, changes }) {
      const { data, error } = await asUser(accessToken)
        .from('routines')
        .update({ ...toColumns(changes), updated_by: userId })
        .eq('id', id)
        .select('*')
        .maybeSingle();
      if (error) throw writeError(error);
      return data ? toRoutine(data) : null;
    },

    async setStatus({ accessToken, userId, id, status }) {
      // The database sets or clears published_at and records the change.
      const { data, error } = await asUser(accessToken)
        .from('routines')
        .update({ status, updated_by: userId })
        .eq('id', id)
        .select('*')
        .maybeSingle();
      if (error) throw writeError(error);
      return data ? toRoutine(data) : null;
    },
  };
}
