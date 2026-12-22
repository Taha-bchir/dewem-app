import type { Tables } from '@dewem/database/types';
import type { FavoriteRoutine } from '@dewem/validators';
import {
  createUserClientFactory,
  databaseError,
  PG_ERROR,
  type SupabaseConfig,
  type UserScope,
} from '../lib/supabase';

export type FavoriteStore = {
  /**
   * Saves a routine for the user. Saving it again changes nothing. `false` if the routine
   * does not exist or is not published.
   */
  add(scope: UserScope & { routineId: string }): Promise<boolean>;
  /** Removes a favorite. Removing one that is not saved changes nothing. */
  remove(scope: UserScope & { routineId: string }): Promise<void>;
  /** The user's saved, still published routines, most recently favorited first. */
  list(scope: UserScope): Promise<FavoriteRoutine[]>;
};

type RoutineColumns = Pick<
  Tables<'routines'>,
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

const toIso = (value: string) => new Date(value).toISOString();

function toFavoriteRoutine(routine: RoutineColumns): FavoriteRoutine {
  return {
    id: routine.id,
    title: routine.title,
    description: routine.description,
    goal: routine.goal,
    level: routine.level,
    durationMinutes: routine.duration_minutes,
    equipment: routine.equipment,
    exerciseCount: Array.isArray(routine.exercises)
      ? routine.exercises.length
      : 0,
    publishedAt: routine.published_at ? toIso(routine.published_at) : null,
  };
}

const ROUTINE_COLUMNS =
  'id, title, description, goal, level, duration_minutes, equipment, exercises, published_at';

/**
 * Favorites, queried as the signed-in user. Row-level security limits every query to the
 * caller's own rows and refuses favorites of routines that are not published; the user id
 * is also passed explicitly so the queries stay correct on their own.
 */
export function createSupabaseFavoriteStore(
  config: SupabaseConfig,
): FavoriteStore {
  const asUser = createUserClientFactory(config);

  return {
    async add({ accessToken, userId, routineId }) {
      const client = asUser(accessToken);

      // Members can only see published routines, so this is also the existence check.
      const { data: routine, error: readError } = await client
        .from('routines')
        .select('id')
        .eq('id', routineId)
        .eq('status', 'published')
        .maybeSingle();
      if (readError) throw databaseError(readError);
      if (!routine) return false;

      const { error } = await client
        .from('routine_favorites')
        .upsert(
          { user_id: userId, routine_id: routineId },
          { onConflict: 'user_id,routine_id', ignoreDuplicates: true },
        );
      if (error) {
        // The routine was unpublished or deleted since the check above.
        if (error.code === PG_ERROR.insufficientPrivilege) return false;
        if (error.code === PG_ERROR.foreignKeyViolation) return false;
        throw databaseError(error);
      }
      return true;
    },

    async remove({ accessToken, userId, routineId }) {
      const { error } = await asUser(accessToken)
        .from('routine_favorites')
        .delete()
        .eq('user_id', userId)
        .eq('routine_id', routineId);
      if (error) throw databaseError(error);
    },

    async list({ accessToken, userId }) {
      const { data, error } = await asUser(accessToken)
        .from('routine_favorites')
        .select(`created_at, routine:routines!inner(${ROUTINE_COLUMNS})`)
        .eq('user_id', userId)
        .eq('routine.status', 'published')
        .order('created_at', { ascending: false })
        .order('routine_id', { ascending: false });
      if (error) throw databaseError(error);

      return (data ?? []).map((row) =>
        toFavoriteRoutine(row.routine as unknown as RoutineColumns),
      );
    },
  };
}
