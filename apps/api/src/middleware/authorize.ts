import type { MiddlewareHandler } from 'hono';
import { AppError } from '@dewem/utils';
import type { AppRole, Profile } from '@dewem/validators';
import type { AccessTokenVerifier } from '../auth/access-token';
import type { Logger } from '../auth/gateway';
import type { ProfileReader } from '../auth/profile-store';
import { readAccessToken, type AuthVariables } from './auth';

/** Set by `authorize()` for the handlers after it. */
export type AccountVariables = AuthVariables & {
  /** The caller's profile, with the roles read from the database for this request. */
  account: Profile;
};

export type Authorize = (
  ...allowedRoles: AppRole[]
) => MiddlewareHandler<{ Variables: AccountVariables }>;

export const AUTHORIZATION_MESSAGES = {
  noProfile:
    'Your account is not ready yet. Please sign in again or contact support.',
  suspended: 'This account has been suspended. Please contact support.',
} as const;

/**
 * Builds `authorize(...roles)`, the guard for every protected endpoint:
 *
 * - `authorize()` lets in any signed-in user whose account is active.
 * - `authorize('admin')` also requires one of the listed roles.
 *
 * It verifies the access token, then reads the caller's profile and roles from the
 * database as that user. Roles never come from the token or the request, so a role that
 * was revoked stops working at once. Denials return `UNAUTHENTICATED`, `SESSION_EXPIRED`
 * or `FORBIDDEN`, and role denials are logged by user id.
 */
export function createAuthorize(deps: {
  verifyAccessToken: AccessTokenVerifier;
  readProfile: ProfileReader;
  logger: Logger;
}): Authorize {
  return (...allowedRoles) =>
    async (c, next) => {
      const accessToken = readAccessToken(c);
      if (!accessToken) {
        throw new AppError('UNAUTHENTICATED');
      }

      const user = await deps.verifyAccessToken(accessToken);
      const account = await deps.readProfile({
        accessToken,
        userId: user.id,
      });

      if (!account) {
        throw new AppError('FORBIDDEN', {
          message: AUTHORIZATION_MESSAGES.noProfile,
        });
      }
      if (account.status === 'suspended') {
        throw new AppError('FORBIDDEN', {
          message: AUTHORIZATION_MESSAGES.suspended,
        });
      }
      if (
        allowedRoles.length > 0 &&
        !allowedRoles.some((role) => account.roles.includes(role))
      ) {
        deps.logger.warn('Access denied: missing role', {
          requestId: c.get('requestId'),
          userId: user.id,
          method: c.req.method,
          path: c.req.path,
          requiredRoles: allowedRoles,
        });
        throw new AppError('FORBIDDEN');
      }

      c.set('user', user);
      c.set('accessToken', accessToken);
      c.set('account', account);
      await next();
    };
}
