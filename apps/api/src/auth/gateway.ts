import { createContextClient } from '@supabase/server/core';
import {
  isAuthRetryableFetchError,
  type AuthError,
  type Session,
  type SupabaseClient,
} from '@supabase/supabase-js';
import { AppError, fromSupabaseAuthError } from '@dewem/utils';
import type { logger } from '../lib/logger';

/** The structured logger's interface, so tests can pass their own. */
export type Logger = Pick<typeof logger, 'info' | 'warn' | 'error'>;

/** A Supabase Auth session. The tokens leave the API only as HttpOnly cookies. */
export type AuthSession = {
  accessToken: string;
  refreshToken: string;
  /** When the access token expires, in Unix seconds. */
  expiresAt: number;
  user: { id: string; email: string | null };
};

/** `local`: this session. `global`: every session of the user. `others`: all but this one. */
export type SignOutScope = 'local' | 'global' | 'others';

export type SignUpInput = {
  email: string;
  password: string;
  displayName?: string;
  dateOfBirth: string;
  /** The web page that the verification email links to. */
  emailRedirectTo: string;
};

/**
 * Everything the auth routes need from Supabase Auth. Failures are thrown as safe
 * {@link AppError}s; Supabase's own messages are never passed on.
 */
export interface AuthGateway {
  /** Creates an unverified account and emails a verification link. */
  signUp(input: SignUpInput): Promise<void>;
  /** Confirms the email address from a verification link and starts a session. */
  verifyEmail(tokenHash: string): Promise<AuthSession>;
  resendVerification(email: string, emailRedirectTo: string): Promise<void>;
  signIn(email: string, password: string): Promise<AuthSession>;
  /** Exchanges a refresh token for a new session. Each refresh token works once. */
  refresh(refreshToken: string): Promise<AuthSession>;
  signOut(accessToken: string, scope: SignOutScope): Promise<void>;
  /** Emails a password reset link. */
  sendPasswordReset(email: string, redirectTo: string): Promise<void>;
  /** Sets a new password from a reset link, ends the user's other sessions, and starts a new one. */
  resetPassword(tokenHash: string, password: string): Promise<AuthSession>;
}

export type SupabaseAuthConfig = {
  url?: string;
  publishableKey?: string;
  logger: Logger;
};

/**
 * Account-existence errors are treated as success by the endpoints that send email, so
 * that their responses never reveal whether someone has an account.
 */
const ACCOUNT_EXISTS_CODES = new Set(['user_already_exists', 'email_exists']);

/** Errors the email-sending endpoints still report. Anything else is logged and hidden. */
const REPORTED_EMAIL_ERRORS = new Set([
  'RATE_LIMITED',
  'SERVICE_UNAVAILABLE',
  'INTERNAL_ERROR',
]);

function toAppError(error: AuthError): AppError {
  // Supabase could not be reached, or it timed out.
  if (isAuthRetryableFetchError(error)) {
    return new AppError('SERVICE_UNAVAILABLE', { cause: error });
  }
  return fromSupabaseAuthError(error);
}

function toAuthSession(session: Session | null): AuthSession {
  if (!session) {
    throw new AppError('INTERNAL_ERROR', {
      cause: new Error('Supabase Auth did not return a session.'),
    });
  }

  return {
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    expiresAt:
      session.expires_at ?? Math.floor(Date.now() / 1000) + session.expires_in,
    user: { id: session.user.id, email: session.user.email ?? null },
  };
}

/** The production {@link AuthGateway}, backed by Supabase Auth through `@supabase/server`. */
export function createSupabaseAuthGateway(
  config: SupabaseAuthConfig,
): AuthGateway {
  const { logger } = config;

  /**
   * A fresh client per operation: sessions live only in that client's memory, so two
   * requests never share one. Fails safely when Supabase is not configured.
   */
  function client(): SupabaseClient {
    if (!config.url || !config.publishableKey) {
      throw new AppError('SERVICE_UNAVAILABLE', {
        message:
          'Accounts are not available right now. Please try again later.',
        cause: new Error(
          'SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY is not set.',
        ),
      });
    }

    return createContextClient({
      env: {
        url: config.url,
        publishableKeys: { default: config.publishableKey },
      },
    });
  }

  /** For endpoints that send email: report only problems the user can act on. */
  function hideEmailError(operation: string, error: AuthError) {
    const appError = toAppError(error);
    if (REPORTED_EMAIL_ERRORS.has(appError.code)) {
      throw appError;
    }
    logger.warn('Auth email request failed; the client was told it was sent', {
      operation,
      code: error.code,
      status: error.status,
    });
  }

  return {
    async signUp({
      email,
      password,
      displayName,
      dateOfBirth,
      emailRedirectTo,
    }) {
      const { error } = await client().auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo,
          // Read by the sign-up trigger (display_name) and by onboarding (date_of_birth).
          data: {
            ...(displayName ? { display_name: displayName } : {}),
            date_of_birth: dateOfBirth,
          },
        },
      });

      if (error && !ACCOUNT_EXISTS_CODES.has(error.code ?? '')) {
        throw toAppError(error);
      }
    },

    async verifyEmail(tokenHash) {
      const { data, error } = await client().auth.verifyOtp({
        type: 'email',
        token_hash: tokenHash,
      });
      if (error) throw toAppError(error);
      return toAuthSession(data.session);
    },

    async resendVerification(email, emailRedirectTo) {
      const { error } = await client().auth.resend({
        type: 'signup',
        email,
        options: { emailRedirectTo },
      });
      if (error) hideEmailError('resendVerification', error);
    },

    async signIn(email, password) {
      const { data, error } = await client().auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw toAppError(error);
      return toAuthSession(data.session);
    },

    async refresh(refreshToken) {
      const { data, error } = await client().auth.refreshSession({
        refresh_token: refreshToken,
      });
      if (error) throw toAppError(error);
      return toAuthSession(data.session);
    },

    async signOut(accessToken, scope) {
      // The logout endpoint is authorized by the user's own access token.
      const { error } = await client().auth.admin.signOut(accessToken, scope);
      if (error) throw toAppError(error);
    },

    async sendPasswordReset(email, redirectTo) {
      const { error } = await client().auth.resetPasswordForEmail(email, {
        redirectTo,
      });
      if (error) hideEmailError('sendPasswordReset', error);
    },

    async resetPassword(tokenHash, password) {
      // One client for all three steps: verifyOtp keeps the recovery session in its memory.
      const supabase = client();

      const { data, error } = await supabase.auth.verifyOtp({
        type: 'recovery',
        token_hash: tokenHash,
      });
      if (error) throw toAppError(error);
      const session = toAuthSession(data.session);

      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });
      if (updateError) {
        // Don't leave the recovery session usable when the password was not changed.
        await supabase.auth.admin.signOut(session.accessToken, 'local');
        throw toAppError(updateError);
      }

      // Whoever knew the old password may still be signed in elsewhere.
      const { error: signOutError } = await supabase.auth.admin.signOut(
        session.accessToken,
        'others',
      );
      if (signOutError) {
        logger.warn('Could not end other sessions after a password reset', {
          userId: session.user.id,
          code: signOutError.code,
        });
      }

      return session;
    },
  };
}
