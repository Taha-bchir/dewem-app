import type { Context, MiddlewareHandler } from 'hono';
import { AppError } from '@dewem/utils';
import type { AccessTokenVerifier, VerifiedUser } from '../auth/access-token';
import { readAccessTokenCookie } from '../auth/session-cookies';

/** Set by {@link requireAuth} for the handlers after it. */
export type AuthVariables = {
  user: VerifiedUser;
  accessToken: string;
};

/**
 * The caller's access token: from `Authorization: Bearer` (API clients and tools) or, when
 * that header is absent, from the session cookie (the web app).
 */
export function readAccessToken(c: Context): string | undefined {
  const header = c.req.header('Authorization');
  if (header !== undefined) {
    const match = /^Bearer\s+(\S+)\s*$/i.exec(header);
    if (!match) {
      throw new AppError('UNAUTHENTICATED');
    }
    return match[1];
  }
  return readAccessTokenCookie(c);
}

/**
 * Lets the request through only with a valid access token. Use it on every endpoint that
 * needs a signed-in user; it proves who the caller is, not what they may access.
 */
export function requireAuth(
  verifyAccessToken: AccessTokenVerifier,
): MiddlewareHandler<{ Variables: AuthVariables }> {
  return async (c, next) => {
    const accessToken = readAccessToken(c);
    if (!accessToken) {
      throw new AppError('UNAUTHENTICATED');
    }

    c.set('user', await verifyAccessToken(accessToken));
    c.set('accessToken', accessToken);
    await next();
  };
}
