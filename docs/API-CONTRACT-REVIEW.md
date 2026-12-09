# Frontend API Contract Review

Reviewed against the backend implementation (`apps/api/src/routes/auth.ts`, `apps/api/src/routes/profile.ts`), shared Zod schemas (`packages/validators/src/auth.ts`, `packages/validators/src/users.ts`), shared error contract (`packages/utils/src/errors.ts`), and OpenAPI specification (`apps/web/src/lib/openapi.ts`, `apps/web/src/lib/openapi-auth.ts`).

## 1. Confirmed Auth & Session Behavior

- **Transport & cookies:** All browser auth and profile calls must send `credentials: 'include'` to `NEXT_PUBLIC_API_BASE_URL`. Sessions rely on `HttpOnly`, `SameSite=Lax` cookies (`dewem_access_token` on `/`, `dewem_refresh_token` on `/v1/auth`); tokens are never included in JSON bodies.
- **Session refresh loop:** When a protected endpoint responds `401` with `error.code === 'SESSION_EXPIRED'`, the client calls `POST /v1/auth/refresh` once and retries the original request. If refresh returns `401`, the client clears local session state and routes to `/login`.
- **Email link callbacks:** Verification links open `/auth/confirm?token_hash=...&type=email`, and password reset links open `/auth/reset-password?token_hash=...&type=recovery`.

## 2. Client-Required Fields & Schemas

| Operation           | Method & Path                       | Request Body (`z.strictObject`)     | Client Validation Rules                                                                                  |
| ------------------- | ----------------------------------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Register            | `POST /v1/auth/register`            | `{ email, password, displayName? }` | `email` trimmed/lowercased (max 254); `password` 8–72 chars; `displayName` optional, trimmed 1–50 chars. |
| Sign in             | `POST /v1/auth/sign-in`             | `{ email, password }`               | `email` valid email; `password` 1–1024 chars (no min-length check on sign-in).                           |
| Sign out            | `POST /v1/auth/sign-out`            | Query `?everywhere=true\|false`     | No body; returns `204`.                                                                                  |
| Verify email        | `POST /v1/auth/verify-email`        | `{ tokenHash }`                     | Non-empty string (max 512) from query string.                                                            |
| Resend verification | `POST /v1/auth/verify-email/resend` | `{ email }`                         | Valid email; always returns `202`.                                                                       |
| Forgot password     | `POST /v1/auth/password/forgot`     | `{ email }`                         | Valid email; always returns `202`.                                                                       |
| Reset password      | `POST /v1/auth/password/reset`      | `{ tokenHash, password }`           | `tokenHash` 1–512 chars; `password` 8–72 chars.                                                          |
| Session             | `GET /v1/auth/session`              | —                                   | Returns `{ user: { id, email }, profile, session: { expiresAt } }`.                                      |
| Get profile         | `GET /v1/me/profile`                | —                                   | Returns `Profile` (`{ id, displayName, status, roles, createdAt, updatedAt }`).                          |
| Update profile      | `PATCH /v1/me/profile`              | `{ displayName }`                   | `displayName` is trimmed 1–50 chars or `null` to clear. Unknown fields are rejected.                     |

## 3. Success & Error Contract

- **Success envelopes:**
  - Auth session endpoints return `AuthSessionResponse` (`200`, or `201` on register without email confirmation).
  - Email-sending endpoints (`register` with verification enabled `202`, `verify-email/resend` `202`, `password/forgot` `202`) return `{ message }`.
  - `POST /v1/auth/sign-out` returns `204 No Content`.
- **Error envelope (`ErrorResponse`):**
  - `{ error: { code, message, retryable, requestId?, fields? } }`
  - `code` is branched on directly by the client (`SESSION_EXPIRED`, `EMAIL_NOT_VERIFIED`, `VALIDATION_FAILED`, `RATE_LIMITED`, `INVALID_CREDENTIALS`, `CONFLICT`, `FORBIDDEN`, `LINK_EXPIRED`, `SERVICE_UNAVAILABLE`).
  - `fields` (`Array<{ field, message }>`) is mapped onto form controls on `VALIDATION_FAILED` (`422`).
  - `Retry-After` response header is surfaced on `RATE_LIMITED` (`429`).

## 4. Contract Mismatches Found & Resolved in Frontend Integration

1. **Profile route path:** `apps/web/src/features/profile/profile-api.ts` previously targeted `/api/v1/me/profile`; updated to `/v1/me/profile`.
2. **Profile authentication & refresh:** `profile-api.ts` previously called `createSupabaseBrowserClient().auth.getSession()` and sent a Bearer header (which was empty when signed in via `/v1/auth/sign-in` HttpOnly cookies). Replaced with shared `requestApi` (`apps/web/src/lib/api-request.ts`) using `credentials: 'include'` and automatic `POST /v1/auth/refresh` retry on `SESSION_EXPIRED`.
3. **Profile request/response payload:** `profile-api.ts` and `profile-experience.tsx` previously read/sent `preferredName` and read `email` from `/v1/me/profile`, and allowed 80-char `displayName`. Aligned with `profileSchema` and `updateProfileSchema` (`{ displayName: string | null }`, max 50 chars, `null` to clear), reading account `email` from `AccountRoleProvider` (`session.user.email`).
4. **Error parsing:** Replaced `value.message` checks with `@dewem/utils` `isApiErrorBody` parsing for `{ error: { code, message, retryable, requestId, fields } }`.

## 5. Local Environment Configuration

- `apps/api/.env.example` sets `PORT=8787`, and `apps/web/src/lib/api-client.ts` + `apps/web/.env.example` now default `NEXT_PUBLIC_API_BASE_URL` to `http://localhost:8787` so the frontend connects to `@dewem/api` out of the box.
- Ensure `WEB_APP_URL` in `apps/api/.env` matches the web origin (`http://localhost:3000`) and `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` are configured in `apps/api/.env` so CORS, `HttpOnly` cookies, and Supabase Auth work locally.
