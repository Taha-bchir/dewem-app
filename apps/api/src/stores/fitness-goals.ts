import { sortFitnessGoals, type FitnessGoal } from '@dewem/validators';
import {
  createUserClientFactory,
  databaseError,
  type SupabaseConfig,
  type UserScope,
} from '../lib/supabase';

/** Reads the signed-in user's own fitness goals, in canonical order. */
export type FitnessGoalReader = (scope: UserScope) => Promise<FitnessGoal[]>;

/** Replaces the signed-in user's fitness goals and returns the stored selection. */
export type FitnessGoalWriter = (
  scope: UserScope & { goals: FitnessGoal[] },
) => Promise<FitnessGoal[]>;

export type FitnessGoalStore = {
  read: FitnessGoalReader;
  replace: FitnessGoalWriter;
};

/**
 * Fitness goals, stored per account. Queries run as the user, so row-level security keeps
 * every account to its own rows; the user id filter only makes that explicit.
 */
export function createSupabaseFitnessGoalStore(
  config: SupabaseConfig,
): FitnessGoalStore {
  const asUser = createUserClientFactory(config);

  return {
    async read({ accessToken, userId }) {
      const { data, error } = await asUser(accessToken)
        .from('user_fitness_goals')
        .select('goal')
        .eq('user_id', userId);
      if (error) throw databaseError(error);
      return sortFitnessGoals((data ?? []).map((row) => row.goal));
    },

    async replace({ accessToken, goals }) {
      // One database function, so the old selection is never half replaced.
      const { data, error } = await asUser(accessToken).rpc(
        'set_fitness_goals',
        { goals },
      );
      if (error) throw databaseError(error);
      return sortFitnessGoals((data ?? []).map((row) => row.goal));
    },
  };
}
