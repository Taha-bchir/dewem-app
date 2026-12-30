# Dewem API

Dewem's HTTP backend, built with [Hono](https://hono.dev) on Node.js. It connects to Postgres on Supabase through the shared `@dewem/database` package.

## Setup

**Requirements:** Node.js 22.12 or later, and pnpm 10.

1. Install dependencies from the repository root:

   ```sh
   pnpm install
   ```

2. Create `apps/api/.env` from the example file:

   ```sh
   cp apps/api/.env.example apps/api/.env
   ```

   Then fill in the values:

   | Variable                   | Where to find it                                                                                                                          |
   | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
   | `PORT`                     | Port the server listens on. Defaults to `8787`.                                                                                           |
   | `SUPABASE_URL`             | Supabase dashboard → Project Settings → API.                                                                                              |
   | `SUPABASE_SECRET_KEY`      | Project Settings → API Keys → secret key. Server-side only: never expose it to the browser.                                               |
   | `SUPABASE_PUBLISHABLE_KEY` | Project Settings → API Keys → publishable key (`sb_publishable_...`). Used to call Supabase Auth for sign-up, sign-in and recovery.       |
   | `WEB_APP_URL`              | Where the web app runs. Defaults to `http://localhost:3000`. The only origin CORS allows, and the base of the links in auth emails.       |
   | `DATABASE_URL`             | Dashboard → **Connect** → **Transaction pooler** (port 6543). Replace `[YOUR-PASSWORD]` with the database password, without the brackets. |

3. Start the dev server, which restarts when you change a file:

   ```sh
   pnpm dev:api
   ```

   The API runs at `http://localhost:8787`.

### Scripts

Run these from `apps/api`. From the repository root, `pnpm build`, `pnpm test`, `pnpm typecheck` and `pnpm lint` run them for every package.

| Command          | What it does                                       |
| ---------------- | -------------------------------------------------- |
| `pnpm dev`       | Runs `src/index.ts` with `tsx` in watch mode.      |
| `pnpm build`     | Bundles the server into `dist/index.js` with tsup. |
| `pnpm start`     | Runs the built server.                             |
| `pnpm test`      | Runs the tests with Vitest.                        |
| `pnpm typecheck` | Type-checks with `tsc`.                            |
| `pnpm lint`      | Lints with ESLint.                                 |

## Environments

`APP_ENV` in `apps/api/.env` selects the environment. The API validates its configuration at startup in [src/config/env.ts](src/config/env.ts) and refuses to start if it's invalid.

| `APP_ENV`     | Used for                                                                 | Credentials                                                                                                      |
| ------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `development` | Local work against the shared development Supabase project. The default. | Optional                                                                                                         |
| `test`        | Automated tests and CI. Set automatically by Vitest and CI.              | Not used                                                                                                         |
| `production`  | The deployed API, with its own Supabase project.                         | `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_PUBLISHABLE_KEY` and `WEB_APP_URL` are required |

The active environment appears in the startup log and in the `environment` field of `GET /health`. The `pnpm db:*` commands print the environment and database host before they run.

## Endpoints

| Method  | Path                           | Description                                                                                                                                                     |
| ------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`   | `/health`                      | Checks that the server is running. Returns `status`, `environment`, `uptime` and `timestamp`.                                                                   |
| `GET`   | `/health/db`                   | Runs `select 1` on Postgres. Returns 200 with `latencyMs` if it works, or 503 with `status: "unavailable"` if it doesn't. The reason is logged, not returned.   |
| `POST`  | `/v1/auth/register`            | `{ email, password, displayName? }`. Creates the account and signs the user in (`201`). With email confirmation on, emails a verification link instead (`202`). |
| `POST`  | `/v1/auth/verify-email`        | `{ tokenHash }` from the verification link. Verifies the email and starts a session.                                                                            |
| `POST`  | `/v1/auth/verify-email/resend` | `{ email }`. Sends a new verification link. Always `202`.                                                                                                       |
| `POST`  | `/v1/auth/sign-in`             | `{ email, password }`. Starts a session.                                                                                                                        |
| `POST`  | `/v1/auth/refresh`             | Uses the refresh cookie to start a new session.                                                                                                                 |
| `POST`  | `/v1/auth/sign-out`            | Ends the session and clears the cookies. `?everywhere=true` ends every session of the user. Always `204`.                                                       |
| `POST`  | `/v1/auth/password/forgot`     | `{ email }`. Emails a password reset link. Always `202`.                                                                                                        |
| `POST`  | `/v1/auth/password/reset`      | `{ tokenHash, password }` from the reset link. Sets the password, ends the user's other sessions and starts a new one.                                          |
| `GET`   | `/v1/auth/session`             | The signed-in user, their profile and roles, and when the session expires.                                                                                      |
| `GET`   | `/v1/me/profile`               | The signed-in user's own profile and roles.                                                                                                                     |
| `PATCH` | `/v1/me/profile`               | `{ displayName }` (`null` clears it). Any other field, such as `status` or `roles`, is refused.                                                                 |

### Sprint 2 endpoints

Every path under `/v1/admin` first passes the shared `authorize('admin')` guard, even a path that does not exist: no or malformed token is `401 UNAUTHENTICATED`, an expired one `401 SESSION_EXPIRED`, and a signed-in user who is not an active admin `403 FORBIDDEN`. Roles are read from the database on each request, and denials are logged by user id.

| Method   | Path                                           | Who            | Description                                                                                                                                                                                                                                                                                                                                                                                 |
| -------- | ---------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/v1/me/fitness-goals`                         | Signed-in user | `{ goals }`: the user's own fitness goals, in canonical order.                                                                                                                                                                                                                                                                                                                              |
| `PUT`    | `/v1/me/fitness-goals`                         | Signed-in user | `{ goals }` replaces the selection. One or more of `weight_loss`, `muscle_building`, `strength`, `endurance`, `general_fitness`, `mobility`.                                                                                                                                                                                                                                                |
| `GET`    | `/v1/admin/session`                            | Admin          | `{ account }`. The admin dashboard calls it before it opens: `200` for an active admin, `403 FORBIDDEN` otherwise.                                                                                                                                                                                                                                                                          |
| `GET`    | `/v1/me/coach-application`                     | Signed-in user | The caller's latest coach application and its status (`pending`, `approved` or `rejected`), or `404` if they never applied.                                                                                                                                                                                                                                                                 |
| `POST`   | `/v1/me/coach-application`                     | Signed-in user | `{ headline, bio, qualifications, experienceYears, specialties, ageGroups }`. Always created `pending` (`201`). `409 CONFLICT` while another application is pending or approved.                                                                                                                                                                                                            |
| `GET`    | `/v1/coaches`                                  | Signed-in user | `{ coaches }`: only approved coaches with an active account and the coach role. `?specialty=` and `?ageGroup=` filter.                                                                                                                                                                                                                                                                      |
| `GET`    | `/v1/admin/coach-applications`                 | Admin          | `{ applications }`, newest first, with the applicant's name. `?status=pending` filters.                                                                                                                                                                                                                                                                                                     |
| `GET`    | `/v1/admin/coach-applications/:id`             | Admin          | One application.                                                                                                                                                                                                                                                                                                                                                                            |
| `POST`   | `/v1/admin/coach-applications/:id/approve`     | Admin          | Approves a pending application and grants the `coach` role in the same transaction. Records reviewer and time. `409` if already reviewed.                                                                                                                                                                                                                                                   |
| `POST`   | `/v1/admin/coach-applications/:id/reject`      | Admin          | `{ reason? }`. Rejects a pending application; no role is granted. The applicant sees the reason. `409` if already reviewed.                                                                                                                                                                                                                                                                 |
| `GET`    | `/v1/routines`                                 | Signed-in user | `{ routines, page }`: published routines as summaries `{ id, title, description, goal, level, durationMinutes, equipment, exerciseCount, publishedAt }` (no exercises), newest published first, ties by `id`. `page` is `{ total, limit, offset }`. Search and filters below. Invalid criteria answer `422 VALIDATION_FAILED` with `fields`.                                                |
| `GET`    | `/v1/routines/:id`                             | Signed-in user | One published routine: the summary fields plus `createdAt`, `updatedAt` and `exercises` in stored order, each `{ position (from 1), name, sets, reps?, durationSeconds?, restSeconds?, notes? }`. Optional fields that are not set are omitted, never filled with `0` or `""`; `equipment: []` means none listed. A draft or unknown id answers `404`.                                      |
| `PUT`    | `/v1/routines/:id/favorite`                    | Signed-in user | Saves a published routine as a favorite. Idempotent: `204` whether or not it was already saved. `404` for an unknown, draft or unpublished routine.                                                                                                                                                                                                                                         |
| `DELETE` | `/v1/routines/:id/favorite`                    | Signed-in user | Removes the favorite. Idempotent: `204` even if it was not saved.                                                                                                                                                                                                                                                                                                                           |
| `GET`    | `/v1/me/favorite-routines`                     | Signed-in user | `{ routines }`: the caller's saved routines, most recently favorited first, as library summaries (`id, title, description, goal, level, durationMinutes, equipment, exerciseCount, publishedAt`). Unpublished routines drop out.                                                                                                                                                            |
| `POST`   | `/v1/workout-sessions`                         | Signed-in user | `{ routineId }`. Starts a session from a published routine and snapshots its exercises, so later routine edits never change it. `201` with the session; `200` with the existing one if this routine is already in progress for the caller (one in-progress session per routine). `404` for an unknown, draft or unpublished routine.                                                        |
| `GET`    | `/v1/workout-sessions/:id`                     | Signed-in user | The caller's session: `{ id, routineId, routineTitle, status, startedAt, completedAt, abandonedAt, updatedAt, exercises }`, each exercise `{ position (from 1), name, sets, reps?, durationSeconds?, restSeconds?, notes?, completedSets, completedAt }` in routine order. Another user's session answers `404`.                                                                            |
| `PATCH`  | `/v1/workout-sessions/:id/exercises/:position` | Signed-in user | `{ completedSets }` (0 up to the exercise's `sets`). Records progress and returns the session; an exercise is done (`completedAt` set) when all its sets are. `409` once the session has ended, `404` for an unknown exercise, `422 VALIDATION_FAILED` for invalid or too many sets.                                                                                                        |
| `POST`   | `/v1/workout-sessions/:id/complete`            | Signed-in user | Completes the session in one transaction. Allowed only while `in_progress` and only when every exercise is done; otherwise `409` and nothing changes. `completedAt` is set if and only if the status is `completed`, so a failed save never leaves a completed session.                                                                                                                     |
| `POST`   | `/v1/workout-sessions/:id/abandon`             | Signed-in user | Abandons an in-progress session (`abandonedAt` set). It never counts as a completed workout. `409` if it already ended.                                                                                                                                                                                                                                                                     |
| `GET`    | `/v1/me/workout-sessions`                      | Signed-in user | `{ sessions, page }`: the caller's history, newest started first, as summaries `{ id, routineId, routineTitle, status, startedAt, completedAt, abandonedAt, updatedAt, exerciseCount, completedExerciseCount }`. `?status=` is `completed` (default), `abandoned`, `in_progress` or `all`; `limit` (1 to 50, default 20) and `offset` page. Completed and abandoned sessions are immutable. |
| `GET`    | `/v1/admin/routines`                           | Admin          | `{ routines }`, drafts included. `?status=draft` or `published` filters.                                                                                                                                                                                                                                                                                                                    |
| `GET`    | `/v1/admin/routines/:id`                       | Admin          | One routine in any state.                                                                                                                                                                                                                                                                                                                                                                   |
| `POST`   | `/v1/admin/routines`                           | Admin          | `{ title, description, level, goal, durationMinutes, exercises }`, all required. Created as a `draft` (`201`). Each exercise is `{ name, sets, reps?, durationSeconds?, restSeconds?, notes? }` with reps or a duration.                                                                                                                                                                    |
| `PATCH`  | `/v1/admin/routines/:id`                       | Admin          | Any of the create fields. Status cannot be changed here.                                                                                                                                                                                                                                                                                                                                    |
| `POST`   | `/v1/admin/routines/:id/publish`               | Admin          | Publishes the routine into the library and sets `publishedAt`.                                                                                                                                                                                                                                                                                                                              |
| `POST`   | `/v1/admin/routines/:id/unpublish`             | Admin          | Takes the routine out of the library (back to `draft`).                                                                                                                                                                                                                                                                                                                                     |

#### Routine library search and filters

`GET /v1/routines` accepts these query parameters. All are optional and combine with AND; unknown parameters and invalid values answer `422 VALIDATION_FAILED`.

| Parameter                    | Meaning                                                                                                                                                                                                                                                                                                                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `q`                          | Text (trimmed, up to 100 characters) matched anywhere in the title or description, ignoring case. `%` and `_` are matched literally. Blank means no search.                                                                                                                                                                                                               |
| `goal`, `level`              | Exact match on a goal (`weight_loss`, `muscle_building`, `strength`, `endurance`, `general_fitness`, `mobility`) or level (`beginner`, `intermediate`, `advanced`).                                                                                                                                                                                                       |
| `forMyGoals=true`            | Keeps routines for the caller's saved fitness goals; with none saved, nothing is filtered.                                                                                                                                                                                                                                                                                |
| `minDuration`, `maxDuration` | Minutes (whole numbers, 1 to 240), inclusive. `minDuration` cannot exceed `maxDuration`.                                                                                                                                                                                                                                                                                  |
| `equipment`                  | The equipment the member has, comma-separated (`equipment=mat,bench`) or repeated. A routine matches when it lists equipment and needs nothing outside this set; `none` routines always match. Values: `none`, `dumbbells`, `kettlebell`, `resistance_band`, `barbell`, `pull_up_bar`, `bench`, `mat`. Routines with no equipment listed never match an equipment filter. |
| `limit`, `offset`            | Paging: `limit` 1 to 50 (default 20), `offset` from 0 (default 0). `page.total` counts all matches.                                                                                                                                                                                                                                                                       |

The OpenAPI document (`/api-docs` in the web app) covers the accounts and profile endpoints of Sprint 1. For later endpoints, this README and the schemas in `packages/validators` are the contract.

### Sprint 3 endpoints

| Method   | Path                                     | Who            | Purpose                                                                                                                                                                                           |
| -------- | ---------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/v1/me/nutrition/daily?date=YYYY-MM-DD` | Signed-in user | `{ date, consumed, incompleteNutrients, targets, entries }`: what the caller consumed that day. `date` is required (the user's local day). `422 VALIDATION_FAILED` for a missing or invalid date. |
| `PATCH`  | `/v1/me/meal-entries/:id`                | Signed-in user | Changes the caller's entry and returns it. `404` if it does not exist or belongs to someone else, `422 VALIDATION_FAILED` for invalid fields, an unknown food or the wrong unit.                  |
| `DELETE` | `/v1/me/meal-entries/:id`                | Signed-in user | Deletes the caller's entry (`204`). `404` if it does not exist, was already deleted or belongs to someone else.                                                                                   |
| `GET`    | `/v1/me/nutrition/history?period=&date=` | Signed-in user | The caller's meals for a day, week or month, with totals per day and for the period. See [Meal history](#meal-history).                                                                           |
| `GET`    | `/v1/me/workout-history`                 | Signed-in user | The caller's completed workouts in full, latest first. See [Workout history](#workout-history).                                                                                                   |
| `GET`    | `/v1/me/calorie-target`                  | Signed-in user | `{ status, notAvailableReason, target, missingInputs, inputs }`: the caller's daily calorie target, or why there is none. See [Calorie target](#calorie-target).                                  |
| `PATCH`  | `/v1/me/calorie-target/inputs`           | Signed-in user | Changes any of the caller's inputs (`null` clears one) and answers the same as the `GET`. `422 VALIDATION_FAILED` for invalid or unknown fields.                                                  |
| `GET`    | `/v1/me/settings`                        | Signed-in user | `{ timeZone }`: the caller's time zone, `UTC` until it is set.                                                                                                                                    |
| `PATCH`  | `/v1/me/settings`                        | Signed-in user | `{ timeZone }`, an IANA name such as `Europe/Paris`. `422 VALIDATION_FAILED` for an unknown zone or a fixed offset such as `+02:00`.                                                              |

`PATCH /v1/me/meal-entries/:id` accepts any of `foodId`, `quantity` (above 0, up to 10000, 2 decimals), `quantityUnit`, `mealType` and `eatenOn` (not in the future), and refuses every other field. `quantityUnit` must be the food's serving unit, so send it together with `foodId` when the new food uses another unit. Changes show up in the next daily nutrition read; moving an entry to another day changes both days.

`consumed` is `{ caloriesKcal, proteinG, carbsG, fatG }`, calculated from the entries on every read and rounded to 1 decimal:

- A day with no entries is all `0`.
- A nutrient that some foods do not state is listed in `incompleteNutrients`; its total only covers the known values. If no entry states it, the total is `null`.
- `targets` is separate from `consumed`: `{ caloriesKcal, proteinG, carbsG, fatG }` with the caller's current [calorie target](#calorie-target) and `null` for the macros, or `null` when there is no target.

Each entry is `{ id, food, quantity, quantityUnit, mealType, eatenOn, createdAt, updatedAt }`. See the [nutrition data model](../../docs/NUTRITION-DATA-MODEL.md).

#### Time zone

Set the time zone once, for example after sign-in, from `Intl.DateTimeFormat().resolvedOptions().timeZone`. It decides which day "today" is in the meal history, and on which day a workout was completed. Until it is set, days follow UTC.

#### Meal history

- `period` is `day` (default), `week` (Monday to Sunday) or `month` (calendar month). `date` is any day in the period; without it, today in the user's time zone. A future date answers `422`.
- The answer is `{ period, from, to, timeZone, today, consumed, incompleteNutrients, days }`. `days` has one item for **every** day of the period, oldest first, also for days without entries: `{ date, consumed, incompleteNutrients, entries }`. Within a day, the entry added first comes first.
- `consumed` and `incompleteNutrients` work as in the daily nutrition, per day and for the whole period.
- Entries are stored under the user's local day, so changing the time zone never moves an old entry to another day.

#### Workout history

- The answer is `{ workouts, timeZone, page }`. Each workout is `{ id, routineId, routineTitle, startedAt, completedAt, completedOn, updatedAt, exercises }`, with the exercises as in `GET /v1/workout-sessions/:id`.
- Only completed sessions, ordered by completion date, latest first. Sessions in progress and abandoned ones are never included.
- Optional `from` and `to` (`YYYY-MM-DD`, both included) are days in the user's time zone, like `completedOn`. `limit` (1 to 50, default 20) and `offset` page.

#### Calorie target

The target is calculated for the individual person. `status` says what to show:

- `ready`: `target` is set.
- `missing_inputs`: ask for the fields in `missingInputs`.
- `not_available`: this person gets no target, and must not be asked for more data. `notAvailableReason` is `under_18` or `needs_medical_guidance`; refer the second group to a doctor or dietitian.

`inputs` always has the current values. The goals are saved with `PUT /v1/me/fitness-goals`, everything else with `PATCH /v1/me/calorie-target/inputs`:

| Input                  | Required | Value                                                                                                                                                                                                                                                            |
| ---------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `goals`                | Yes      | The user's fitness goals.                                                                                                                                                                                                                                        |
| `birthDate`            | Yes      | `YYYY-MM-DD`.                                                                                                                                                                                                                                                    |
| `sex`                  | Yes      | `female` or `male`. Explain that the formula only has these two.                                                                                                                                                                                                 |
| `heightCm`, `weightKg` | Yes      | 100 to 250 and 30 to 300, with 1 decimal at most.                                                                                                                                                                                                                |
| `activityLevel`        | Yes      | `sedentary` (mostly sitting, little exercise), `light` (light exercise 1 to 3 days a week), `moderate` (3 to 5 days), `active` (hard exercise 6 to 7 days) or `very_active` (hard daily exercise and physical work).                                             |
| `needsMedicalGuidance` | Yes      | `true` or `false`. Ask it as one question: "Are you pregnant or breastfeeding, do you have or have you had an eating disorder, or do you have a condition or take medicine that affects your diet?" Only the yes or no is stored, so do not ask which one it is. |
| `bodyFatPercent`       | No       | 5 to 60, with 1 decimal at most. Fits the target to people with more or less muscle than average. Suggest it only to users who had it measured: home scales can be well off.                                                                                     |
| `pace`                 | No       | `gentle`, `standard` (used when it is `null`) or `fast`: how quickly to lose weight or build muscle.                                                                                                                                                             |

`target` is `{ caloriesKcal, formula, bmrKcal, maintenanceKcal, goalAdjustmentPercent, limitedBy, raisedToMinimum, calculatedAt }`, so the app can explain how the number came about. `limitedBy` says why the target follows the goal less than the user asked for:

| `limitedBy`      | What to tell the user                                                                                                                  |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `underweight`    | Your weight is already low for your height, so this target keeps your weight. If you want to lose more, please talk to a doctor first. |
| `healthy_weight` | Your weight is already in the healthy range, so this target uses the gentle pace.                                                      |
| `older_adult`    | From 65 on, losing weight is best planned with a doctor or dietitian. This target keeps your weight.                                   |
| `high_weight`    | You can build muscle without eating more, so this target keeps your weight.                                                            |

`raisedToMinimum` means the calculation gave less than the safe minimum, so the target is that minimum. Always show that a target is an estimate and not medical advice.

The saved target follows every change to the goals or the inputs by itself. The inputs are personal health data: `null` erases one, and sending `null` for all of them erases everything together with the target. Deleting the account does the same. The rules and their sources are in the [nutrition data model](../../docs/NUTRITION-DATA-MODEL.md#calorie-target-rules).

### Sprint 1 flow for the web app

1. **Register** with `POST /v1/auth/register`. With email confirmation off (Sprint 1), the answer is `201` and the user is signed in.
2. **Sign in** with `POST /v1/auth/sign-in`, and **sign out** with `POST /v1/auth/sign-out`.
3. **On app load**, call `GET /v1/auth/session`: `200` means signed in; `UNAUTHENTICATED` means show sign-in.
4. **Any call** that answers `SESSION_EXPIRED`: call `POST /v1/auth/refresh` once, then retry. If the refresh fails, show sign-in.
5. **Profile:** `GET /v1/me/profile` and `PATCH /v1/me/profile`. Use `profile.roles` to show or hide role-specific screens; the server enforces the same rules, so hiding a screen is only for convenience.
6. Send every request with `credentials: 'include'`, and branch on `error.code` (see [Errors](#errors)).

You can send example requests from [test/health.http](test/health.http) with the REST Client extension in VS Code, or with a JetBrains IDE's built-in HTTP client.

## Accounts and sessions

The auth endpoints in [src/routes/auth.ts](src/routes/auth.ts) call Supabase Auth with the publishable key, through [`@supabase/server`](https://github.com/supabase/server).

- **Session cookies.** Endpoints that start a session set two cookies: `dewem_access_token` (path `/`) and `dewem_refresh_token` (path `/v1/auth`). Both last 30 days, are `HttpOnly` and `SameSite=Lax`, and `Secure` in production. Tokens are never in response bodies, so page scripts can't read them.
- **Calling the API from the browser.** Send requests with `credentials: 'include'`. CORS only allows `WEB_APP_URL`. The web app and the API must share a site (for example `app.dewem.com` and `api.dewem.com`) for the cookies to be sent.
- **Expired sessions.** Access tokens last about an hour, but their cookie is kept for 30 days on purpose: an expired token still reaches the API, which answers `SESSION_EXPIRED` rather than `UNAUTHENTICATED`. Call `POST /v1/auth/refresh` once and retry. If that fails too, the user signs in again. Sign-out also uses the refresh token when the access token has expired, so the session always ends on the server.
- **Protected endpoints** use `authorize` (see [Roles](#roles-and-protected-endpoints)).
- **Safe answers about accounts.** A wrong email and a wrong password both return `INVALID_CREDENTIALS`. Resending a verification email and password reset answer the same way whether or not an account exists. Registering an email that's taken returns `CONFLICT` with a generic message; with email confirmation on, Supabase hides even that and the answer is the usual `202`.
- **Suspended accounts** (`profiles.status = 'suspended'`) can't sign in, and lose their session at the next refresh or `GET /v1/auth/session`.
- **Logs** record registrations, sign-ins, verifications and password resets by user id and request id only. Supabase Auth keeps its own audit log of every auth event.

### Roles and protected endpoints

Roles live in `public.user_roles` (see the users-and-roles migration): `member` for every account (a regular user), plus `coach` and `admin`. Every new account gets `member` automatically. Only trusted server-side code grants or revokes roles; users can't change their own roles or status, through the API or the database.

Protect an endpoint with `authorize`, exported from [src/app.ts](src/app.ts) and built in [src/middleware/authorize.ts](src/middleware/authorize.ts):

```ts
routes.get('/v1/things', authorize(), handler); // any active signed-in user
routes.post('/v1/admin/things', authorize('admin'), handler); // admins only
routes.get('/v1/clients', authorize('coach', 'admin'), handler); // either role
```

For each request it:

1. reads the access token from `Authorization: Bearer` or the session cookie, and verifies it against the project's signing keys (JWKS) → `UNAUTHENTICATED` or `SESSION_EXPIRED`;
2. reads the caller's profile and roles from the database, as the caller → `FORBIDDEN` if the account is suspended or has no profile;
3. checks the required roles → `FORBIDDEN` with a generic message, logged with the user id, method, path and required roles.

Roles are never taken from the token or the request, so a revoked role stops working on the next request. Handlers then read `c.var.user` (id, email), `c.var.account` (profile with roles) and `c.var.accessToken`. Database queries should run as the user (`createContextClient` with that token) so row-level security applies too.

### Supabase project settings

Set these once per Supabase project (Dashboard → Authentication):

1. **Sign In / Providers → Email:** enable the email provider. Leave **Confirm email** off until the web app has the `/auth/confirm` page: with it on, nobody can sign in before verifying their email.
2. **JWT Keys:** the project must use JWT signing keys (the default for new projects), so the API can verify access tokens with the public keys.

For email verification and password recovery, also:

3. **URL Configuration → Redirect URLs:** add `<WEB_APP_URL>/auth/confirm` and `<WEB_APP_URL>/auth/reset-password`.
4. **Emails → Templates:** make the links send the token hash to the web app.
   - **Confirm signup:** `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email`
   - **Reset password:** `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery`
5. **Confirm email:** turn it on once the `/auth/confirm` page exists.

The web app's `/auth/confirm` page sends `token_hash` to `POST /v1/auth/verify-email`; `/auth/reset-password` asks for a new password and sends both to `POST /v1/auth/password/reset`.

## Errors

Every error response has the same body, defined in `@dewem/utils` and documented in the OpenAPI spec:

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Some of the information provided is invalid.",
    "retryable": false,
    "requestId": "8f9c2e4a-...",
    "fields": [{ "field": "email", "message": "Enter a valid email address." }]
  }
}
```

- `code` is stable and each code always uses the same HTTP status. Clients branch on it.
- `message` is safe to show to users. Internal details are logged with the `requestId` and never returned.
- `requestId` matches the `X-Request-Id` response header.
- `fields` appears only for `VALIDATION_FAILED`.

To return an error from a route, throw an `AppError` from `@dewem/utils`:

```ts
import { AppError, fromSupabaseAuthError, validationError } from '@dewem/utils';

throw new AppError('NOT_FOUND');
throw validationError(result.error.issues); // Zod issues → field errors
throw fromSupabaseAuthError(error); // Supabase Auth error → safe code
```

Anything else that's thrown becomes `INTERNAL_ERROR` (500), and unknown routes return `NOT_FOUND`.

Errors the auth endpoints return:

| Code                  | When                                                                                                      |
| --------------------- | --------------------------------------------------------------------------------------------------------- |
| `VALIDATION_FAILED`   | Invalid input, listed in `fields`: email format, password length (8–72), display name, or unknown fields. |
| `BAD_REQUEST`         | The body isn't JSON (`Content-Type: application/json` is required), or is over 16 KB.                     |
| `INVALID_CREDENTIALS` | Sign-in with a wrong email or password. Never says which.                                                 |
| `EMAIL_NOT_VERIFIED`  | Sign-in before verifying the email address.                                                               |
| `LINK_EXPIRED`        | A verification or reset link that was already used or is too old.                                         |
| `UNAUTHENTICATED`     | No session: no access token, no refresh cookie, or a malformed `Authorization` header.                    |
| `SESSION_EXPIRED`     | The access token expired or is invalid (refresh), or the refresh token no longer works (sign in again).   |
| `FORBIDDEN`           | The account is suspended, or Supabase has sign-ups turned off.                                            |
| `CONFLICT`            | Registration with an email that's already registered (generic message).                                   |
| `RATE_LIMITED`        | Supabase Auth's rate limits, including on emails. Wait `Retry-After` seconds.                             |
| `SERVICE_UNAVAILABLE` | Supabase Auth can't be reached, or `SUPABASE_URL`/`SUPABASE_PUBLISHABLE_KEY` aren't set.                  |
