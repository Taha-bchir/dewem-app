import { createContextClient } from '@supabase/server/core';
import { AppError } from '@dewem/utils';
import type { Database } from '@dewem/database/types';
import type { Profile } from '@dewem/validators';
import { toProfileResponse } from '../lib/profiles';

/** Reads the signed-in user's own profile and roles, or `null` if they have no profile. */
export type ProfileReader = (input: {
  accessToken: string;
  userId: string;
}) => Promise<Profile | null>;

export type ProfileReaderConfig = {
  url?: string;
  publishableKey?: string;
};

/**
 * Queries as the user, so the database's row-level security decides what is visible:
 * a user can only ever read their own profile and roles.
 */
export function createSupabaseProfileReader(
  config: ProfileReaderConfig,
): ProfileReader {
  return async ({ accessToken, userId }) => {
    if (!config.url || !config.publishableKey) {
      throw new AppError('SERVICE_UNAVAILABLE', {
        cause: new Error(
          'SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY is not set.',
        ),
      });
    }

    const supabase = createContextClient<Database>({
      auth: { token: accessToken },
      env: {
        url: config.url,
        publishableKeys: { default: config.publishableKey },
      },
    });

    const [profileResult, rolesResult] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, display_name, status, created_at, updated_at')
        .eq('id', userId)
        .maybeSingle(),
      supabase.from('user_roles').select('role').eq('user_id', userId),
    ]);

    const error = profileResult.error ?? rolesResult.error;
    if (error) {
      throw new AppError('INTERNAL_ERROR', { cause: error });
    }
    if (!profileResult.data) {
      return null;
    }

    return toProfileResponse(
      profileResult.data,
      (rolesResult.data ?? []).map((row) => row.role),
    );
  };
}
