import {
  DEFAULT_TIME_ZONE,
  timeZoneSchema,
  type UpdateUserSettingsInput,
  type UserSettings,
} from '@dewem/validators';
import {
  createUserClientFactory,
  databaseError,
  type SupabaseConfig,
  type UserScope,
} from '../lib/supabase';

export type UserSettingsStore = {
  /** The caller's settings, with defaults for what they never set. */
  read(scope: UserScope): Promise<UserSettings>;
  update(
    scope: UserScope & { changes: UpdateUserSettingsInput },
  ): Promise<UserSettings>;
};

/**
 * Account settings, queried as the signed-in user, so row-level security keeps every
 * account to its own row.
 */
export function createSupabaseUserSettingsStore(
  config: SupabaseConfig,
): UserSettingsStore {
  const asUser = createUserClientFactory(config);

  return {
    async read({ accessToken, userId }) {
      const { data, error } = await asUser(accessToken)
        .from('user_settings')
        .select('time_zone')
        .eq('user_id', userId)
        .maybeSingle();
      if (error) throw databaseError(error);
      // The database cannot check that a zone exists, and an unknown one would break every
      // date calculation.
      const timeZone = timeZoneSchema.safeParse(data?.time_zone);
      return { timeZone: timeZone.success ? timeZone.data : DEFAULT_TIME_ZONE };
    },

    async update({ accessToken, userId, changes }) {
      const { data, error } = await asUser(accessToken)
        .from('user_settings')
        .upsert(
          { user_id: userId, time_zone: changes.timeZone },
          { onConflict: 'user_id' },
        )
        .select('time_zone')
        .single();
      if (error) throw databaseError(error);
      return { timeZone: data.time_zone };
    },
  };
}
