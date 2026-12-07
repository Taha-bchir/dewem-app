import { AppError, errorCodeFromStatus, type ErrorCode } from './errors';

/** The fields of a Supabase `AuthError` that the mapping reads. */
export type AuthErrorLike = {
  code?: string;
  status?: number;
};

type Mapping = { code: ErrorCode; field?: string; message?: string };

/**
 * Maps Supabase Auth error codes to the API's error codes. Supabase's own messages are
 * never forwarded. Codes that would reveal whether an account exists are mapped to
 * generic errors.
 */
const SUPABASE_AUTH_ERRORS: Record<string, Mapping> = {
  invalid_credentials: { code: 'INVALID_CREDENTIALS' },
  email_not_confirmed: { code: 'EMAIL_NOT_VERIFIED' },

  weak_password: {
    code: 'VALIDATION_FAILED',
    field: 'password',
    message: 'Choose a stronger password.',
  },
  same_password: {
    code: 'VALIDATION_FAILED',
    field: 'password',
    message: 'Your new password must be different from your current one.',
  },
  email_address_invalid: {
    code: 'VALIDATION_FAILED',
    field: 'email',
    message: 'Use a different email address.',
  },
  validation_failed: { code: 'VALIDATION_FAILED' },
  bad_json: { code: 'BAD_REQUEST' },

  no_authorization: { code: 'UNAUTHENTICATED' },
  session_expired: { code: 'SESSION_EXPIRED' },
  session_not_found: { code: 'SESSION_EXPIRED' },
  refresh_token_not_found: { code: 'SESSION_EXPIRED' },
  refresh_token_already_used: { code: 'SESSION_EXPIRED' },
  flow_state_expired: { code: 'SESSION_EXPIRED' },
  flow_state_not_found: { code: 'SESSION_EXPIRED' },
  reauthentication_needed: {
    code: 'SESSION_EXPIRED',
    message: 'Please sign in again to continue.',
  },

  otp_expired: { code: 'LINK_EXPIRED' },

  user_banned: { code: 'FORBIDDEN' },
  signup_disabled: {
    code: 'FORBIDDEN',
    message: 'New accounts cannot be created right now.',
  },
  email_provider_disabled: {
    code: 'FORBIDDEN',
    message: 'New accounts cannot be created right now.',
  },

  // Saying "this email is taken" would let anyone check who has an account.
  user_already_exists: {
    code: 'CONFLICT',
    message: 'Unable to create an account with these details.',
  },
  email_exists: {
    code: 'CONFLICT',
    message: 'Unable to create an account with these details.',
  },
  conflict: { code: 'CONFLICT' },

  over_request_rate_limit: { code: 'RATE_LIMITED' },
  over_email_send_rate_limit: {
    code: 'RATE_LIMITED',
    message:
      'Too many emails have been sent. Please wait a few minutes and try again.',
  },
  over_sms_send_rate_limit: { code: 'RATE_LIMITED' },

  request_timeout: { code: 'SERVICE_UNAVAILABLE' },
  unexpected_failure: { code: 'SERVICE_UNAVAILABLE' },
  hook_timeout: { code: 'SERVICE_UNAVAILABLE' },
  hook_timeout_after_retry: { code: 'SERVICE_UNAVAILABLE' },
};

/** Converts a Supabase Auth error into a safe {@link AppError}. */
export function fromSupabaseAuthError(error: AuthErrorLike): AppError {
  const mapping = error.code ? SUPABASE_AUTH_ERRORS[error.code] : undefined;

  if (!mapping) {
    return new AppError(errorCodeFromStatus(error.status ?? 500), {
      cause: error,
    });
  }

  return new AppError(mapping.code, {
    cause: error,
    ...(mapping.field
      ? {
          fields: [
            {
              field: mapping.field,
              message: mapping.message ?? 'This value is invalid.',
            },
          ],
        }
      : { message: mapping.message }),
  });
}
