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

/**
 * Both cookies last 30 days. The access token inside expires much sooner (about an hour),
 * but the cookie is kept on purpose: an expired token still reaches the API, which answers
 * `SESSION_EXPIRED`, and the client knows to call `POST /v1/auth/refresh`. If the cookie
 * expired with the token, the API would answer `UNAUTHENTICATED` and the user would look
 * signed out while their refresh token is still valid.
 */
export const SESSION_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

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
) {
  setCookie(c, ACCESS_TOKEN_COOKIE, session.accessToken, {
    ...baseOptions(settings),
    path: '/',
    maxAge: SESSION_COOKIE_MAX_AGE_SECONDS,
  });
  setCookie(c, REFRESH_TOKEN_COOKIE, session.refreshToken, {
    ...baseOptions(settings),
    path: REFRESH_TOKEN_COOKIE_PATH,
    maxAge: SESSION_COOKIE_MAX_AGE_SECONDS,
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
