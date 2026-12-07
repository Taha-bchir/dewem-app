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

   | Variable              | Where to find it                                                                                                                          |
   | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
   | `PORT`                | Port the server listens on. Defaults to `8787`.                                                                                           |
   | `SUPABASE_URL`        | Supabase dashboard → Project Settings → API.                                                                                              |
   | `SUPABASE_SECRET_KEY` | Project Settings → API Keys → secret key. Server-side only: never expose it to the browser.                                               |
   | `DATABASE_URL`        | Dashboard → **Connect** → **Transaction pooler** (port 6543). Replace `[YOUR-PASSWORD]` with the database password, without the brackets. |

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

| `APP_ENV`     | Used for                                                                 | Credentials                                                           |
| ------------- | ------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| `development` | Local work against the shared development Supabase project. The default. | Optional                                                              |
| `test`        | Automated tests and CI. Set automatically by Vitest and CI.              | Not used                                                              |
| `production`  | The deployed API, with its own Supabase project.                         | `DATABASE_URL`, `SUPABASE_URL` and `SUPABASE_SECRET_KEY` are required |

The active environment appears in the startup log and in the `environment` field of `GET /health`. The `pnpm db:*` commands print the environment and database host before they run.

## Endpoints

| Method | Path         | Description                                                                                                                                                   |
| ------ | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/health`    | Checks that the server is running. Returns `status`, `environment`, `uptime` and `timestamp`.                                                                 |
| `GET`  | `/health/db` | Runs `select 1` on Postgres. Returns 200 with `latencyMs` if it works, or 503 with `status: "unavailable"` if it doesn't. The reason is logged, not returned. |

You can send example requests from [test/health.http](test/health.http) with the REST Client extension in VS Code, or with a JetBrains IDE's built-in HTTP client.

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
