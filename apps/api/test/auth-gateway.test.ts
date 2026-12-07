import { AuthApiError, AuthRetryableFetchError } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '@dewem/utils';

// A fake Supabase client: every auth call is a mock that each test sets up.
const auth = {
  signUp: vi.fn(),
  verifyOtp: vi.fn(),
  resend: vi.fn(),
  signInWithPassword: vi.fn(),
  refreshSession: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  updateUser: vi.fn(),
  admin: { signOut: vi.fn() },
};
const createContextClient = vi.fn<(options: unknown) => { auth: typeof auth }>(
  () => ({ auth }),
);

vi.mock('@supabase/server/core', () => ({
  createContextClient: (options: unknown) => createContextClient(options),
}));

const { createSupabaseAuthGateway } = await import('../src/auth/gateway');

const config = {
  url: 'https://project.supabase.co',
  publishableKey: 'sb_publishable_test',
};
const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
const gateway = createSupabaseAuthGateway({ ...config, logger });

const supabaseSession = {
  access_token: 'access',
  refresh_token: 'refresh',
  expires_in: 3600,
  expires_at: 1_800_000_000,
  token_type: 'bearer',
  user: { id: 'user-1', email: 'alex@example.com' },
};
const ok = (data: unknown = {}) => ({ data, error: null });
const fail = (code: string, status = 400) => ({
  data: { user: null, session: null },
  error: new AuthApiError('Supabase says no', status, code),
});

async function appErrorCode(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    return (error as AppError).code;
  }
  throw new Error('Expected an error.');
}

beforeEach(() => {
  vi.clearAllMocks();
  auth.admin.signOut.mockResolvedValue({ data: null, error: null });
});

describe('createSupabaseAuthGateway', () => {
  it('uses the publishable key, never the secret key', async () => {
    auth.signInWithPassword.mockResolvedValue(ok({ session: supabaseSession }));

    await gateway.signIn('alex@example.com', 'pw');

    expect(createContextClient).toHaveBeenCalledWith({
      env: {
        url: config.url,
        publishableKeys: { default: 'sb_publishable_test' },
      },
    });
  });

  it('returns sessions in the API shape', async () => {
    auth.signInWithPassword.mockResolvedValue(ok({ session: supabaseSession }));

    expect(await gateway.signIn('alex@example.com', 'pw')).toEqual({
      accessToken: 'access',
      refreshToken: 'refresh',
      expiresAt: 1_800_000_000,
      user: { id: 'user-1', email: 'alex@example.com' },
    });
  });

  it('is unavailable when Supabase is not configured', async () => {
    const unconfigured = createSupabaseAuthGateway({ logger });

    expect(await appErrorCode(unconfigured.signIn('a@example.com', 'pw'))).toBe(
      'SERVICE_UNAVAILABLE',
    );
    expect(createContextClient).not.toHaveBeenCalled();
  });

  it('maps Supabase errors to safe codes', async () => {
    auth.signInWithPassword.mockResolvedValueOnce(fail('invalid_credentials'));
    auth.signInWithPassword.mockResolvedValueOnce(fail('email_not_confirmed'));

    expect(await appErrorCode(gateway.signIn('a@example.com', 'pw'))).toBe(
      'INVALID_CREDENTIALS',
    );
    expect(await appErrorCode(gateway.signIn('a@example.com', 'pw'))).toBe(
      'EMAIL_NOT_VERIFIED',
    );
  });

  it('reports network failures as a temporary outage', async () => {
    auth.signInWithPassword.mockResolvedValue({
      data: { user: null, session: null },
      error: new AuthRetryableFetchError('fetch failed', 0),
    });

    expect(await appErrorCode(gateway.signIn('a@example.com', 'pw'))).toBe(
      'SERVICE_UNAVAILABLE',
    );
  });

  describe('signUp', () => {
    const input = {
      email: 'alex@example.com',
      password: 'correct horse battery',
      displayName: 'Alex',
      emailRedirectTo: 'http://localhost:3000/auth/confirm',
    };

    it('passes the display name as sign-up metadata', async () => {
      auth.signUp.mockResolvedValue(ok({ user: {}, session: null }));

      await gateway.signUp(input);

      expect(auth.signUp).toHaveBeenCalledWith({
        email: 'alex@example.com',
        password: 'correct horse battery',
        options: {
          emailRedirectTo: 'http://localhost:3000/auth/confirm',
          data: { display_name: 'Alex' },
        },
      });
    });

    it('sends no metadata without a display name', async () => {
      auth.signUp.mockResolvedValue(ok({ user: {}, session: null }));

      await gateway.signUp({ ...input, displayName: undefined });

      expect(auth.signUp).toHaveBeenCalledWith(
        expect.objectContaining({
          options: expect.objectContaining({ data: {} }),
        }),
      );
    });

    it('returns the session when email confirmation is off', async () => {
      auth.signUp.mockResolvedValue(
        ok({ user: supabaseSession.user, session: supabaseSession }),
      );

      expect(await gateway.signUp(input)).toMatchObject({
        accessToken: 'access',
        user: { id: 'user-1' },
      });
    });

    it('returns null when the email must be verified first', async () => {
      auth.signUp.mockResolvedValue(ok({ user: {}, session: null }));

      expect(await gateway.signUp(input)).toBeNull();
    });

    it('reports a duplicate email as a generic conflict', async () => {
      auth.signUp.mockResolvedValueOnce(fail('user_already_exists', 422));
      auth.signUp.mockResolvedValueOnce(fail('email_exists', 422));

      for (let attempt = 0; attempt < 2; attempt += 1) {
        await expect(gateway.signUp(input)).rejects.toMatchObject({
          code: 'CONFLICT',
          message: 'Unable to create an account with these details.',
        });
      }
    });

    it('reports weak passwords on the password field', async () => {
      auth.signUp.mockResolvedValue(fail('weak_password', 422));

      await expect(gateway.signUp(input)).rejects.toMatchObject({
        code: 'VALIDATION_FAILED',
        fields: [{ field: 'password', message: 'Choose a stronger password.' }],
      });
    });
  });

  describe('emails that must not reveal accounts', () => {
    it('hides errors that would show whether an address is registered', async () => {
      auth.resend.mockResolvedValue(fail('user_not_found', 404));
      auth.resetPasswordForEmail.mockResolvedValue(
        fail('email_address_invalid'),
      );

      await expect(
        gateway.resendVerification(
          'nobody@example.com',
          'http://x/auth/confirm',
        ),
      ).resolves.toBeUndefined();
      await expect(
        gateway.sendPasswordReset('nobody@example.com', 'http://x/reset'),
      ).resolves.toBeUndefined();
      expect(logger.warn).toHaveBeenCalledTimes(2);
    });

    it('still reports rate limits', async () => {
      auth.resetPasswordForEmail.mockResolvedValue(
        fail('over_email_send_rate_limit', 429),
      );

      expect(
        await appErrorCode(
          gateway.sendPasswordReset('a@example.com', 'http://x'),
        ),
      ).toBe('RATE_LIMITED');
    });
  });

  it('verifies email links of the email type', async () => {
    auth.verifyOtp.mockResolvedValue(ok({ session: supabaseSession }));

    await gateway.verifyEmail('hash');

    expect(auth.verifyOtp).toHaveBeenCalledWith({
      type: 'email',
      token_hash: 'hash',
    });
  });

  it('reports expired links', async () => {
    auth.verifyOtp.mockResolvedValue(fail('otp_expired', 403));

    expect(await appErrorCode(gateway.verifyEmail('old'))).toBe('LINK_EXPIRED');
  });

  it('reports a refresh token that no longer works as an expired session', async () => {
    auth.refreshSession.mockResolvedValue(fail('refresh_token_already_used'));

    expect(await appErrorCode(gateway.refresh('used'))).toBe('SESSION_EXPIRED');
  });

  it('signs out with the user’s own access token', async () => {
    await gateway.signOut('access', 'global');

    expect(auth.admin.signOut).toHaveBeenCalledWith('access', 'global');
  });

  describe('resetPassword', () => {
    it('verifies the link, sets the password, then ends the other sessions', async () => {
      auth.verifyOtp.mockResolvedValue(ok({ session: supabaseSession }));
      auth.updateUser.mockResolvedValue(ok({ user: {} }));

      const session = await gateway.resetPassword('hash', 'new password 1');

      expect(auth.verifyOtp).toHaveBeenCalledWith({
        type: 'recovery',
        token_hash: 'hash',
      });
      expect(auth.updateUser).toHaveBeenCalledWith({
        password: 'new password 1',
      });
      expect(auth.admin.signOut).toHaveBeenCalledWith('access', 'others');
      expect(session.accessToken).toBe('access');
      // All three steps share one client, which holds the recovery session.
      expect(createContextClient).toHaveBeenCalledTimes(1);
    });

    it('ends the recovery session when the password is refused', async () => {
      auth.verifyOtp.mockResolvedValue(ok({ session: supabaseSession }));
      auth.updateUser.mockResolvedValue(fail('same_password', 422));

      await expect(
        gateway.resetPassword('hash', 'old password'),
      ).rejects.toMatchObject({
        code: 'VALIDATION_FAILED',
      });
      expect(auth.admin.signOut).toHaveBeenCalledWith('access', 'local');
    });

    it('does not change the password when the link has expired', async () => {
      auth.verifyOtp.mockResolvedValue(fail('otp_expired', 403));

      expect(
        await appErrorCode(gateway.resetPassword('old', 'new password 1')),
      ).toBe('LINK_EXPIRED');
      expect(auth.updateUser).not.toHaveBeenCalled();
    });
  });
});
