import {
  accountEmailSchema,
  authMessageResponseSchema,
  authSessionResponseSchema,
  displayNameSchema,
  newPasswordSchema,
  signInSchema,
  type AuthMessageResponse,
  type AuthSessionResponse,
  type EmailRequestInput,
  type RegisterInput,
  type ResetPasswordInput,
  type SignInInput,
  type VerifyEmailInput,
} from '@dewem/validators';
import { ApiClientError, requestApi } from '@/lib/api-request';

export { ApiClientError as AuthApiError };
export type { FieldError as AuthFieldError } from '@dewem/utils';

export type RegisterResult =
  | { kind: 'authenticated'; session: AuthSessionResponse }
  | { kind: 'verification_required'; message: string };

function parseSessionPayload(payload: unknown, status: number) {
  const parsed = authSessionResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiClientError(
      'The authentication service returned an invalid session.',
      { status },
    );
  }
  return parsed.data;
}

function parseMessagePayload(payload: unknown, status: number) {
  const parsed = authMessageResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiClientError(
      'The authentication service returned an unexpected response.',
      { status },
    );
  }
  return parsed.data;
}

export async function signIn(input: SignInInput): Promise<AuthSessionResponse> {
  const { response, payload } = await requestApi('/v1/auth/sign-in', {
    method: 'POST',
    body: input,
  });
  return parseSessionPayload(payload, response.status);
}

export async function registerAccount(
  input: RegisterInput,
): Promise<RegisterResult> {
  const { response, payload } = await requestApi('/v1/auth/register', {
    method: 'POST',
    body: input,
  });

  if (response.status === 202) {
    const data = parseMessagePayload(payload, response.status);
    return { kind: 'verification_required', message: data.message };
  }

  return {
    kind: 'authenticated',
    session: parseSessionPayload(payload, response.status),
  };
}

export async function requestPasswordReset(
  input: EmailRequestInput,
): Promise<AuthMessageResponse> {
  const { response, payload } = await requestApi('/v1/auth/password/forgot', {
    method: 'POST',
    body: input,
  });
  return parseMessagePayload(payload, response.status);
}

export async function resetPassword(
  input: ResetPasswordInput,
): Promise<AuthSessionResponse> {
  const { response, payload } = await requestApi('/v1/auth/password/reset', {
    method: 'POST',
    body: input,
  });
  return parseSessionPayload(payload, response.status);
}

export async function verifyEmail(
  input: VerifyEmailInput,
): Promise<AuthSessionResponse> {
  const { response, payload } = await requestApi('/v1/auth/verify-email', {
    method: 'POST',
    body: input,
  });
  return parseSessionPayload(payload, response.status);
}

export async function resendVerification(
  input: EmailRequestInput,
): Promise<AuthMessageResponse> {
  const { response, payload } = await requestApi(
    '/v1/auth/verify-email/resend',
    {
      method: 'POST',
      body: input,
    },
  );
  return parseMessagePayload(payload, response.status);
}

export async function signOut(everywhere = false): Promise<void> {
  const suffix = everywhere ? '?everywhere=true' : '';
  await requestApi(`/v1/auth/sign-out${suffix}`, { method: 'POST' });
}

export function validateEmailField(email: string): string | null {
  const result = accountEmailSchema.safeParse(email);
  return result.success
    ? null
    : (result.error.issues[0]?.message ?? 'Enter a valid email address.');
}

export function validateSignInPasswordField(password: string): string | null {
  const result = signInSchema.shape.password.safeParse(password);
  return result.success
    ? null
    : (result.error.issues[0]?.message ?? 'Enter your password.');
}

export function validateNewPasswordField(password: string): string | null {
  const result = newPasswordSchema.safeParse(password);
  return result.success
    ? null
    : (result.error.issues[0]?.message ?? 'Enter a valid password.');
}

export function validateDisplayNameField(displayName: string): string | null {
  if (!displayName.trim()) {
    return null;
  }
  const result = displayNameSchema.safeParse(displayName);
  return result.success
    ? null
    : (result.error.issues[0]?.message ?? 'Enter a valid display name.');
}

export function validateConfirmPasswordField(
  password: string,
  confirmPassword: string,
): string | null {
  if (!confirmPassword) {
    return 'Confirm your password.';
  }
  if (password !== confirmPassword) {
    return 'Passwords do not match.';
  }
  return null;
}

export function getFieldErrorMap(
  fields: readonly { field: string; message: string }[],
): Record<string, string> {
  const mapped: Record<string, string> = {};
  for (const item of fields) {
    if (!(item.field in mapped)) {
      mapped[item.field] = item.message;
    }
  }
  return mapped;
}

export function getSafeRedirectPath(
  redirectParam: string | null,
  fallback = '/',
): string {
  if (!redirectParam) {
    return fallback;
  }
  if (redirectParam.startsWith('/') && !redirectParam.startsWith('//')) {
    return redirectParam;
  }
  return fallback;
}
