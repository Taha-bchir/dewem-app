import { createContextClient } from '@supabase/server/core';
import type { PostgrestError, SupabaseClient } from '@supabase/supabase-js';
import { AppError } from '@dewem/utils';
import type { Database } from '@dewem/database/types';

/** The signed-in user a query runs for. */
export type UserScope = { accessToken: string; userId: string };

export type SupabaseConfig = {
  url?: string;
  publishableKey?: string;
};

export type UserClient = SupabaseClient<Database>;

/**
 * Builds Supabase clients that act as the signed-in user, so the database's row-level
 * security decides what each query may see or change. Fails safely when Supabase is not
 * configured.
 */
export function createUserClientFactory(config: SupabaseConfig) {
  return (accessToken: string): UserClient => {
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
  };
}

/** Postgres error codes that the stores turn into specific API errors. */
export const PG_ERROR = {
  checkViolation: '23514',
  uniqueViolation: '23505',
  foreignKeyViolation: '23503',
  insufficientPrivilege: '42501',
  invalidParameter: '22023',
  wrongState: '55000',
  noDataFound: 'P0002',
} as const;

/**
 * Turns a database error into a safe API error. Permission, missing-row and state errors
 * raised by policies or functions keep their meaning; every other detail stays in the logs.
 */
export function databaseError(error: PostgrestError): AppError {
  switch (error.code) {
    case PG_ERROR.insufficientPrivilege:
      return new AppError('FORBIDDEN', { cause: error });
    case PG_ERROR.noDataFound:
      return new AppError('NOT_FOUND', { cause: error });
    case PG_ERROR.uniqueViolation:
    case PG_ERROR.wrongState:
      return new AppError('CONFLICT', { cause: error });
    default:
      return new AppError('INTERNAL_ERROR', { cause: error });
  }
}
