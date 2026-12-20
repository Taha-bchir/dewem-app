import { AppError } from '@dewem/utils';
import type { Tables, TablesUpdate } from '@dewem/database/types';
import type {
  CreateRoutineInput,
  FitnessGoal,
  Routine,
  RoutineExercise,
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
  goal?: FitnessGoal;
  level?: TrainingLevel;
  /** Keeps routines for any of these goals. */
  goals?: FitnessGoal[];
};

export type RoutineStore = {
  /** The member library: published routines only, newest first. */
  listPublished(
    caller: Caller & { filters?: RoutineLibraryFilters },
  ): Promise<Routine[]>;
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
    async listPublished({ accessToken, filters = {} }) {
      let query = asUser(accessToken)
        .from('routines')
        .select('*')
        .eq('status', 'published')
        .order('published_at', { ascending: false });
      if (filters.goal) query = query.eq('goal', filters.goal);
      if (filters.level) query = query.eq('level', filters.level);
      if (filters.goals) query = query.in('goal', filters.goals);

      const { data, error } = await query;
      if (error) throw databaseError(error);
      return (data ?? []).map(toRoutine);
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
