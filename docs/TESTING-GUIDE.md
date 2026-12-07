# Dewem App Testing Guide

Use this guide **after you have completed [SETUP.md](./SETUP.md)**. It walks
through checking the running app in a browser and running the repository's
automated quality commands.

This is a foundation check, not a test of Dewem business features. There are
no sign-in screens, Dewem database tables, business API routes, or fitness
workflows yet. `apps/api` contains only a README and is not runnable; the
backend framework has not been selected.

## Before you begin

Confirm that you have:

- Installed dependencies with `pnpm install --frozen-lockfile`.
- Created `apps/web/.env.local` if you want to test the hosted Supabase
  connection.
- Put the team's hosted development project URL and public anon/publishable
  key in that file if testing Supabase.
- Kept `NEXT_PUBLIC_API_BASE_URL` at its default (`http://localhost:3001`) or
  set it to the backend origin for your environment.
- Opened a PowerShell terminal at the repository root.

You do not need Docker, a local database, or the Supabase CLI.

## Test 1: Start the development app

From the repository root, run:

```powershell
pnpm dev
```

Keep the terminal open. Wait until Next.js reports that it is ready, then open
the local address it prints (normally `http://localhost:3000`).

The app's `pnpm dev` script prepares Swagger UI files before starting Next.js.
Use this workspace command rather than running `next dev` directly.
This command starts only the web app. It does not start the future API service.

## Test 2: Check the website in a browser

Visit the home page:

```text
http://localhost:3000
```

Confirm the page loads without a Next.js error page. If the browser cannot
connect, check the development terminal for startup errors and make sure you
are using the port printed by Next.js.

If possible, inspect the page at both desktop and narrow/mobile widths. This
checks the responsive shell only; there are no complete feature screens yet.

## Test 3: Check the liveness endpoint

Open:

```text
http://localhost:3000/api/health
```

Expected result: HTTP `200` and the JSON response:

```json
{ "status": "ok" }
```

This confirms the Next.js app can respond to a simple HTTP request. It does
not check Supabase.

## Test 4: Check the OpenAPI document and Swagger UI

Open the OpenAPI document:

```text
http://localhost:3000/api/openapi.json
```

Confirm that it displays JSON with `"openapi": "3.0.3"` and paths for:

- `/api/health`
- `/api/health/supabase`

Then open Swagger UI:

```text
http://localhost:3000/api-docs
```

Confirm the Dewem API page loads and lists the System health endpoints.
To test an endpoint from Swagger, expand its `GET` operation, choose **Try it
out**, then **Execute**. The liveness endpoint should return HTTP `200` with
`{"status":"ok"}`.

The Swagger document's system health routes belong to the web app. The
separate business API is not yet implemented, so this guide does not make
requests to `localhost:3001` or test business endpoints.

## Test 5: Check hosted Supabase connectivity

This test requires valid hosted project values in `apps/web/.env.local`.
Open:

```text
http://localhost:3000/api/health/supabase
```

When the URL and public key are valid and the hosted Auth service is reachable,
expect HTTP `200`:

```json
{ "status": "ok" }
```

If the hosted Auth service is unavailable, the route returns HTTP `503`:

```json
{ "status": "unavailable" }
```

If you see a configuration error, make sure both variable names are spelled
exactly as in `apps/web/.env.example`, replace the placeholders with the
development project's values, save the file, and restart `pnpm dev`.

This web route checks whether the configured Supabase Auth health endpoint
responds. It does not check that a database query works, that user permissions
are correct, or that RLS policies work. Those require backend integration,
database schemas, and feature-specific tests, which are not part of this
foundation.

## Test 6: Run automated project checks

When you finish browser checks, return to the development terminal and press
Ctrl+C. Stop the dev server before building because Next.js development and
production builds use the same output folder.

From the repository root, run:

```powershell
pnpm lint
pnpm typecheck
pnpm format:check
pnpm build
```

Each command should finish successfully:

- `pnpm lint` checks code style and common errors with ESLint.
- `pnpm typecheck` checks TypeScript types without emitting build files.
- `pnpm format:check` checks Prettier formatting without changing files.
- `pnpm build` creates an optimized production build of the workspace app.

If a command fails, read the first error in the terminal output, fix that
problem, then rerun the failing command.

## Optional: test the production build

After `pnpm build` succeeds, start the production server:

```powershell
pnpm --filter @dewem/web exec next start --port 3000
```

Repeat the browser checks against the production server. Stop it with Ctrl+C
when finished. If port 3000 is already occupied, use a different port, for
example:

```powershell
pnpm --filter @dewem/web exec next start --port 3100
```

Then use `http://localhost:3100` instead.

## Common results and what to do

| What you see                                             | What it means / what to do                                                                       |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Home page loads, health is `200`                         | The web app is running.                                                                          |
| Swagger UI page is blank or assets are missing           | Stop the server and start it again with `pnpm dev` from the repository root.                     |
| Supabase health returns `503`                            | Check the hosted project URL/key, confirm the hosted project is available, then restart Next.js. |
| Supabase route reports missing environment configuration | Check both variable names in `apps/web/.env.local`; save and restart Next.js.                    |
| `pnpm build` fails while `pnpm dev` is running           | Stop the dev server with Ctrl+C and retry the build.                                             |
| Port 3000 is already in use                              | Use the alternate address shown by Next.js or start production on another port.                  |
| Nothing is listening on port 3001                        | Expected: the API service has not been initialized yet.                                          |
| Any check fails                                          | Keep the complete first error message; it helps the team diagnose the issue.                     |

## Stop the app

In the terminal running `pnpm dev` or the production server, press Ctrl+C.
This stops only the local web app. The hosted Supabase project is managed
separately in the Supabase Dashboard.

## What this guide does not test

The current foundation intentionally has no product workflows. These checks do
not test:

- User registration, login, or session handling
- Dewem tables, database reads/writes, or data permissions
- Storage uploads and downloads
- PWA installation or offline behavior
- A deployed production domain

Add focused tests for those behaviors when the related features are built.
