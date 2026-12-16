import type { PostgrestError } from '@supabase/supabase-js';
import { AppError } from '@dewem/utils';
import type { Profile, UpdateProfileInput } from '@dewem/validators';
import { toProfileResponse } from '../lib/profiles';
import {
  createUserClientFactory,
  type SupabaseConfig,
  type UserClient,
  type UserScope,
} from '../lib/supabase';

/** Reads the signed-in user's own profile and roles, or `null` if they have no profile. */
export type ProfileReader = (input: UserScope) => Promise<Profile | null>;

/** Updates the signed-in user's own profile. `null` if the database refused or found no row. */
export type ProfileUpdater = (
  input: UserScope & { changes: UpdateProfileInput },
) => Promise<Profile | null>;

export type ProfileStoreConfig = SupabaseConfig;

const PROFILE_COLUMNS = 'id, display_name, status, created_at, updated_at';

/** Postgres check-constraint violation, e.g. a display name the database refuses. */
const CHECK_VIOLATION = '23514';

/**
 * Every query runs as the user, so the database's row-level security decides what is
 * visible and what may change: a user can only read and update their own profile, and
 * only its display name. Roles and status are never written here.
 */
export function createSupabaseProfileStore(config: ProfileStoreConfig): {
  read: ProfileReader;
  update: ProfileUpdater;
} {
  const asUser = createUserClientFactory(config);

  async function readRoles(supabase: UserClient, userId: string) {
    const { data, error } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId);
    if (error) throw databaseError(error);
    return (data ?? []).map((row) => row.role);
  }

  return {
    async read({ accessToken, userId }) {
      const supabase = asUser(accessToken);
      const [profileResult, roles] = await Promise.all([
        supabase
          .from('profiles')
          .select(PROFILE_COLUMNS)
          .eq('id', userId)
          .maybeSingle(),
        readRoles(supabase, userId),
      ]);

      if (profileResult.error) throw databaseError(profileResult.error);
      return profileResult.data
        ? toProfileResponse(profileResult.data, roles)
        : null;
    },

    async update({ accessToken, userId, changes }) {
      const supabase = asUser(accessToken);
      const { data, error } = await supabase
        .from('profiles')
        .update({ display_name: changes.displayName })
        .eq('id', userId)
        .select(PROFILE_COLUMNS)
        .maybeSingle();

      if (error) {
        if (error.code === CHECK_VIOLATION) {
          throw new AppError('VALIDATION_FAILED', {
            cause: error,
            fields: [
              { field: 'displayName', message: 'Enter a valid display name.' },
            ],
          });
        }
        throw databaseError(error);
      }
      if (!data) return null;

      return toProfileResponse(data, await readRoles(supabase, userId));
    },
  };
}

/** Database details stay in the logs; the client gets a generic error. */
function databaseError(error: PostgrestError) {
  return new AppError('INTERNAL_ERROR', { cause: error });
}
