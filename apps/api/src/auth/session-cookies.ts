import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { CookieOptions } from 'hono/utils/cookie';
import type { AuthSession } from './gateway';

/**
 * Session tokens live in HttpOnly cookies, so page scripts (and anything injected into
 * them) can never read them. SameSite=Lax keeps them off cross-site requests.
 */
export const ACCESS_TOKEN_COOKIE = 'dewem_access_token';
export const REFRESH_TOKEN_COOKIE = 'dewem_refresh_token';

/** The refresh token is only sent to the auth endpoints, which are the only ones using it. */
export const REFRESH_TOKEN_COOKIE_PATH = '/v1/auth';
export const REFRESH_TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export type SessionCookieSettings = {
  /** Send cookies over HTTPS only. On in production. */
  secure: boolean;
};

function baseOptions(settings: SessionCookieSettings): CookieOptions {
  return { httpOnly: true, secure: settings.secure, sameSite: 'Lax' };
}

export function setSessionCookies(
  c: Context,
  session: AuthSession,
  settings: SessionCookieSettings,
  nowMs: number = Date.now(),
) {
  setCookie(c, ACCESS_TOKEN_COOKIE, session.accessToken, {
    ...baseOptions(settings),
    path: '/',
    // The cookie expires with the token it holds.
    maxAge: Math.max(0, session.expiresAt - Math.floor(nowMs / 1000)),
  });
  setCookie(c, REFRESH_TOKEN_COOKIE, session.refreshToken, {
    ...baseOptions(settings),
    path: REFRESH_TOKEN_COOKIE_PATH,
    maxAge: REFRESH_TOKEN_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookies(
  c: Context,
  settings: SessionCookieSettings,
) {
  deleteCookie(c, ACCESS_TOKEN_COOKIE, { ...baseOptions(settings), path: '/' });
  deleteCookie(c, REFRESH_TOKEN_COOKIE, {
    ...baseOptions(settings),
    path: REFRESH_TOKEN_COOKIE_PATH,
  });
}

export const readAccessTokenCookie = (c: Context) =>
  getCookie(c, ACCESS_TOKEN_COOKIE);

export const readRefreshTokenCookie = (c: Context) =>
  getCookie(c, REFRESH_TOKEN_COOKIE);
