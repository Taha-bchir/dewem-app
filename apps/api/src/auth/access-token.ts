import { fromSupabaseUrl } from '@supabase/server';
import {
  verifyCredentials,
  type VerifyCredentialsOptions,
} from '@supabase/server/core';
import { AppError } from '@dewem/utils';

/** The caller, as proven by a valid Supabase access token. */
export type VerifiedUser = {
  id: string;
  email: string | null;
  /** When the access token expires, in Unix seconds. */
  expiresAt: number;
};

/** Checks an access token and returns its user, or throws a safe {@link AppError}. */
export type AccessTokenVerifier = (
  accessToken: string,
) => Promise<VerifiedUser>;

/** A JSON Web Key Set, e.g. `{ keys: [...] }` from the project's JWKS endpoint. */
export type JsonWebKeySet = Exclude<
  NonNullable<VerifyCredentialsOptions['env']>['jwks'],
  URL | null | undefined
>;

export type AccessTokenVerifierConfig = {
  url?: string;
  /** Inline keys, for tests. Otherwise they are fetched from the project and cached. */
  jwks?: JsonWebKeySet;
};

/**
 * Verifies Supabase access tokens locally against the project's signing keys (JWKS), and
 * checks that they were issued by this project's Auth server. Requires the project to use
 * JWT signing keys, which new Supabase projects do by default.
 */
export function createAccessTokenVerifier(
  config: AccessTokenVerifierConfig,
): AccessTokenVerifier {
  return async (accessToken) => {
    if (!config.url) {
      throw new AppError('SERVICE_UNAVAILABLE', {
        cause: new Error('SUPABASE_URL is not set.'),
      });
    }

    const { data, error } = await verifyCredentials(
      { token: accessToken, apikey: null },
      {
        auth: 'user',
        issuer: fromSupabaseUrl(config.url),
        env: {
          url: config.url,
          jwks:
            config.jwks ??
            new URL('/auth/v1/.well-known/jwks.json', config.url),
        },
      },
    );

    if (error) {
      // 5xx: the keys could not be loaded, so a valid token could not be checked.
      if (error.status >= 500) {
        throw new AppError('SERVICE_UNAVAILABLE', { cause: error });
      }
      // Expired, tampered with, or from another project. Refreshing or signing in again fixes it.
      throw new AppError('SESSION_EXPIRED', { cause: error });
    }

    const claims = data.jwtClaims;
    if (data.authMode !== 'user' || !claims?.sub) {
      throw new AppError('UNAUTHENTICATED');
    }

    return {
      id: claims.sub,
      email: typeof claims.email === 'string' ? claims.email : null,
      expiresAt: claims.exp ?? 0,
    };
  };
}
