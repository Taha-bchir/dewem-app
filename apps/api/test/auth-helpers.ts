import { Hono } from 'hono';
import { requestId } from 'hono/request-id';
import { vi } from 'vitest';
import { AppError, type ApiErrorBody } from '@dewem/utils';
import type { Profile } from '@dewem/validators';
import type { VerifiedUser } from '../src/auth/access-token';
import type { AuthGateway, AuthSession } from '../src/auth/gateway';
import { errorHandler, notFoundHandler } from '../src/middleware/error-handler';
import { createAuthRoutes, type AuthRouteDeps } from '../src/routes/auth';

export const NOW_MS = Date.parse('2026-12-07T12:00:00Z');
export const NOW_S = NOW_MS / 1000;
export const WEB_APP_URL = 'http://localhost:3000';

export const userA = {
  id: '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b',
  email: 'alex@example.com',
};
export const userB = {
  id: '0b6a9c1d-2e3f-4a5b-8c7d-6e5f4a3b2c1d',
  email: 'sam@example.com',
};

export function sessionFor(
  user: { id: string; email: string },
  suffix = '1',
): AuthSession {
  return {
    accessToken: `access-${user.id}-${suffix}`,
    refreshToken: `refresh-${user.id}-${suffix}`,
    expiresAt: NOW_S + 3600,
    user: { id: user.id, email: user.email },
  };
}

export function profileFor(
  user: { id: string },
  status: Profile['status'] = 'active',
): Profile {
  return {
    id: user.id,
    displayName: 'Alex',
    status,
    roles: ['member'],
    createdAt: '2026-12-07T10:00:00.000Z',
    updatedAt: '2026-12-07T10:00:00.000Z',
  };
}

/** A gateway whose methods are all mocks that fail until a test sets them up. */
export function createFakeGateway() {
  const notSetUp = () =>
    Promise.reject(new Error('This gateway method was not set up.'));
  return {
    signUp: vi.fn<AuthGateway['signUp']>(notSetUp),
    verifyEmail: vi.fn<AuthGateway['verifyEmail']>(notSetUp),
    resendVerification: vi.fn<AuthGateway['resendVerification']>(notSetUp),
    signIn: vi.fn<AuthGateway['signIn']>(notSetUp),
    refresh: vi.fn<AuthGateway['refresh']>(notSetUp),
    signOut: vi.fn<AuthGateway['signOut']>(() => Promise.resolve()),
    sendPasswordReset: vi.fn<AuthGateway['sendPasswordReset']>(notSetUp),
    resetPassword: vi.fn<AuthGateway['resetPassword']>(notSetUp),
  };
}

/** Access tokens made by {@link sessionFor} are valid; anything else is expired. */
export function fakeVerifier(tokens: Record<string, VerifiedUser>) {
  return vi.fn(async (token: string) => {
    const user = tokens[token];
    if (!user) throw new AppError('SESSION_EXPIRED');
    return user;
  });
}

export function createAuthTestApp(overrides: Partial<AuthRouteDeps> = {}) {
  const gateway = createFakeGateway();
  const profiles = new Map<string, Profile>([
    [userA.id, profileFor(userA)],
    [userB.id, profileFor(userB)],
  ]);
  const verifyAccessToken = fakeVerifier({
    [sessionFor(userA).accessToken]: { ...userA, expiresAt: NOW_S + 3600 },
    [sessionFor(userB).accessToken]: { ...userB, expiresAt: NOW_S + 3600 },
  });
  // Like row-level security: a token only ever sees its own user's profile.
  const readProfile = vi.fn<AuthRouteDeps['readProfile']>(
    async ({ accessToken, userId }) => {
      if (!accessToken.includes(userId)) return null;
      return profiles.get(userId) ?? null;
    },
  );
  const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };

  const deps: AuthRouteDeps = {
    gateway,
    verifyAccessToken,
    readProfile,
    webAppUrl: WEB_APP_URL,
    cookies: { secure: true },
    logger,
    now: () => NOW_MS,
    ...overrides,
  };

  const app = new Hono();
  app.use('*', requestId());
  app.onError(errorHandler);
  app.notFound(notFoundHandler);
  app.route('/v1/auth', createAuthRoutes(deps));

  return { app, gateway, profiles, readProfile, verifyAccessToken, logger };
}

export function postJson(body: unknown, headers: Record<string, string> = {}) {
  return {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  };
}

export async function errorOf(response: Response) {
  return ((await response.json()) as ApiErrorBody).error;
}

/** Parses `Set-Cookie` headers into name → { value, attributes }. */
export function setCookies(response: Response) {
  const cookies = new Map<string, { value: string; attributes: string[] }>();
  for (const header of response.headers.getSetCookie()) {
    const [pair = '', ...attributes] = header.split(';').map((s) => s.trim());
    const index = pair.indexOf('=');
    cookies.set(pair.slice(0, index), {
      value: pair.slice(index + 1),
      attributes: attributes.map((a) => a.toLowerCase()),
    });
  }
  return cookies;
}

/** A Cookie request header for the given session, as a browser would send to /v1/auth. */
export function cookieHeader(session: AuthSession) {
  return `dewem_access_token=${session.accessToken}; dewem_refresh_token=${session.refreshToken}`;
}
