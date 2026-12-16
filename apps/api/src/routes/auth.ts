import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { AppError } from '@dewem/utils';
import {
  emailRequestSchema,
  registerSchema,
  resetPasswordSchema,
  signInSchema,
  signOutQuerySchema,
  verifyEmailSchema,
  type AuthMessageResponse,
  type AuthSessionResponse,
  type Profile,
} from '@dewem/validators';
import type { AccessTokenVerifier } from '../auth/access-token';
import type {
  AuthGateway,
  AuthSession,
  Logger,
  SignOutScope,
} from '../auth/gateway';
import type { ProfileReader } from '../auth/profile-store';
import {
  clearSessionCookies,
  readRefreshTokenCookie,
  setSessionCookies,
  type SessionCookieSettings,
} from '../auth/session-cookies';
import { readJsonBody, readQuery } from '../lib/validation';
import {
  readAccessToken,
  requireAuth,
  type AuthVariables,
} from '../middleware/auth';

export type AuthRouteDeps = {
  gateway: AuthGateway;
  verifyAccessToken: AccessTokenVerifier;
  readProfile: ProfileReader;
  /** Base URL of the web app. Email links open pages under it. */
  webAppUrl: string;
  cookies: SessionCookieSettings;
  logger: Logger;
};

/**
 * Web app pages that the emails link to. Supabase appends `token_hash` and `type`; the page
 * sends the token hash to `POST /v1/auth/verify-email` or `POST /v1/auth/password/reset`.
 */
export const EMAIL_LINK_PATHS = {
  verifyEmail: '/auth/confirm',
  resetPassword: '/auth/reset-password',
} as const;

// Where an email is sent, the same answer whether or not an account exists.
export const AUTH_MESSAGES = {
  verificationSent: 'Check your email for a link to verify your account.',
  verificationResent:
    'If this email address still needs verifying, we have sent a new link.',
  passwordResetSent:
    'If an account uses this email address, we have sent a link to reset its password.',
  suspended: 'This account has been suspended. Please contact support.',
} as const;

const message = (text: string): AuthMessageResponse => ({ message: text });

const toIso = (unixSeconds: number) =>
  new Date(unixSeconds * 1000).toISOString();

/** Registration, sign-in, sign-out and sessions, plus email verification and password recovery. */
export function createAuthRoutes(deps: AuthRouteDeps) {
  const { gateway, logger } = deps;
  const emailLink = (path: string) => new URL(path, deps.webAppUrl).toString();

  /** Ends a session on the server. Failure only means it was already gone. */
  async function revokeSession(
    c: Context,
    accessToken: string,
    scope: SignOutScope,
  ) {
    try {
      await gateway.signOut(accessToken, scope);
    } catch (error) {
      logger.warn('Could not revoke a session', {
        requestId: c.get('requestId'),
        scope,
        error,
      });
    }
  }

  /** Suspended accounts may not keep or start a session. */
  async function refuseIfSuspended(
    c: Context,
    profile: Profile | null,
    accessToken: string,
  ) {
    if (profile?.status !== 'suspended') return;

    await revokeSession(c, accessToken, 'local');
    clearSessionCookies(c, deps.cookies);
    logger.info('Refused a session for a suspended account', {
      requestId: c.get('requestId'),
      userId: profile.id,
    });
    throw new AppError('FORBIDDEN', { message: AUTH_MESSAGES.suspended });
  }

  /** Sets the session cookies and returns the user, after checking the account may be used. */
  async function startSession(
    c: Context,
    session: AuthSession,
    event?: string,
    status: 200 | 201 = 200,
  ) {
    const profile = await deps.readProfile({
      accessToken: session.accessToken,
      userId: session.user.id,
    });
    await refuseIfSuspended(c, profile, session.accessToken);

    setSessionCookies(c, session, deps.cookies);
    if (event) {
      logger.info(event, {
        requestId: c.get('requestId'),
        userId: session.user.id,
      });
    }

    const body: AuthSessionResponse = {
      user: session.user,
      profile,
      session: { expiresAt: toIso(session.expiresAt) },
    };
    return c.json(body, status);
  }

  const routes = new Hono<{ Variables: AuthVariables }>();

  routes.use('*', bodyLimit({ maxSize: 16 * 1024 }));
  routes.use('*', async (c, next) => {
    await next();
    // Responses about sessions must never be cached by browsers or proxies.
    c.header('Cache-Control', 'no-store');
  });

  routes.post('/register', async (c) => {
    const input = await readJsonBody(c, registerSchema);
    const session = await gateway.signUp({
      ...input,
      emailRedirectTo: emailLink(EMAIL_LINK_PATHS.verifyEmail),
    });

    // Without email confirmation, the new user is signed in straight away.
    if (session) {
      return startSession(c, session, 'User registered', 201);
    }
    return c.json(message(AUTH_MESSAGES.verificationSent), 202);
  });

  routes.post('/verify-email', async (c) => {
    const { tokenHash } = await readJsonBody(c, verifyEmailSchema);
    const session = await gateway.verifyEmail(tokenHash);
    return startSession(c, session, 'Email verified');
  });

  routes.post('/verify-email/resend', async (c) => {
    const { email } = await readJsonBody(c, emailRequestSchema);
    await gateway.resendVerification(
      email,
      emailLink(EMAIL_LINK_PATHS.verifyEmail),
    );
    return c.json(message(AUTH_MESSAGES.verificationResent), 202);
  });

  routes.post('/sign-in', async (c) => {
    const { email, password } = await readJsonBody(c, signInSchema);
    const session = await gateway.signIn(email, password);
    return startSession(c, session, 'User signed in');
  });

  routes.post('/refresh', async (c) => {
    const refreshToken = readRefreshTokenCookie(c);
    if (!refreshToken) {
      throw new AppError('UNAUTHENTICATED');
    }

    let session: AuthSession;
    try {
      session = await gateway.refresh(refreshToken);
    } catch (error) {
      // A used, expired or revoked refresh token never works again: drop the cookies.
      if (error instanceof AppError && error.status === 401) {
        clearSessionCookies(c, deps.cookies);
      }
      throw error;
    }
    return startSession(c, session);
  });

  routes.post('/sign-out', async (c) => {
    const { everywhere } = readQuery(c, signOutQuerySchema);
    const scope: SignOutScope = everywhere === 'true' ? 'global' : 'local';

    let accessToken: string | undefined;
    try {
      accessToken = readAccessToken(c);
    } catch {
      accessToken = undefined;
    }
    const refreshToken = readRefreshTokenCookie(c);

    let revoked = false;
    if (accessToken) {
      try {
        await gateway.signOut(accessToken, scope);
        revoked = true;
      } catch {
        // Most likely the access token has expired; the refresh token is tried next.
      }
    }
    // The access token may have expired (its cookie outlives it), but the refresh token
    // still finds the session, so it is still ended on the server.
    if (!revoked && refreshToken) {
      try {
        const current = await gateway.refresh(refreshToken);
        await gateway.signOut(current.accessToken, scope);
        revoked = true;
      } catch {
        // The session has already ended.
      }
    }
    if (!revoked && (accessToken || refreshToken)) {
      logger.warn('Could not revoke a session', {
        requestId: c.get('requestId'),
        scope,
      });
    }

    clearSessionCookies(c, deps.cookies);
    return c.body(null, 204);
  });

  routes.post('/password/forgot', async (c) => {
    const { email } = await readJsonBody(c, emailRequestSchema);
    await gateway.sendPasswordReset(
      email,
      emailLink(EMAIL_LINK_PATHS.resetPassword),
    );
    return c.json(message(AUTH_MESSAGES.passwordResetSent), 202);
  });

  routes.post('/password/reset', async (c) => {
    const { tokenHash, password } = await readJsonBody(c, resetPasswordSchema);
    const session = await gateway.resetPassword(tokenHash, password);
    return startSession(c, session, 'Password reset');
  });

  routes.get('/session', requireAuth(deps.verifyAccessToken), async (c) => {
    const user = c.get('user');
    const accessToken = c.get('accessToken');

    const profile = await deps.readProfile({ accessToken, userId: user.id });
    await refuseIfSuspended(c, profile, accessToken);

    const body: AuthSessionResponse = {
      user: { id: user.id, email: user.email },
      profile,
      session: { expiresAt: toIso(user.expiresAt) },
    };
    return c.json(body, 200);
  });

  return routes;
}
