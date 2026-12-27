# Dewem Team Setup

This guide helps a new team member set up Dewem on Windows, connect to the
team's hosted Supabase project, run the web app, and verify the foundation.
Follow the steps in order. You do not need Docker or a local Supabase
installation.

## What you are setting up

Dewem is a pnpm/Turborepo monorepo. The current web application is
`apps/web`, built with Next.js App Router. A separate backend is reserved at
`apps/api`; it currently contains only a README and is not runnable. The
backend framework has not been selected. Shared code lives in `packages/`,
and Supabase is the hosted service for database, authentication, and future
file storage.

This repository is a foundation, not a finished product. It does not yet
include sign-in screens, Dewem business tables, dashboards, fitness workflows,
or PWA installation.

### Supabase setup for the team

- Use one shared **development** Supabase project to start. Every teammate can
  connect their local app to the same project; each person keeps their own
  ignored `.env.local` file.
- Keep production in a separate Supabase project. Configure its values in the
  deployment platform, not in a developer's local file.
- Team members need Dashboard access only if they need to manage the project,
  inspect data, or apply reviewed SQL. Running the app only requires the
  project URL and public anon/publishable key.
- This repository does not run Supabase locally. Do not use Docker, Supabase
  CLI commands, or `pnpm db:*` commands for this setup.

## 1. Install the prerequisites

Install these on your Windows computer:

1. **Git** — to clone the repository.
2. **Node.js 22.12 or later** — use the version required by the root
   `package.json`.
3. **pnpm 10.33.0** — the repository pins this version in `package.json`.
4. **VS Code** (recommended) — open the repository and use its PowerShell
   terminal.
5. Access to the team's Supabase project if you need to run the hosted
   connectivity check.

Open PowerShell and check the installed versions:

```powershell
git --version
node --version
pnpm --version
```

If `pnpm` is not available and your Node.js installation includes Corepack,
enable the pinned pnpm version:

```powershell
corepack enable
corepack prepare pnpm@10.33.0 --activate
pnpm --version
```

If your organization manages Node.js or package managers centrally, use its
approved installation method instead. The expected pnpm version is `10.33.0`.

## 2. Clone the repository and install dependencies

Replace `<repository-url>` with the Git URL shared by the team:

```powershell
git clone <repository-url> dewem
Set-Location .\dewem
```

Confirm that you are in the repository root. You should see `package.json`,
`pnpm-workspace.yaml`, `pnpm-lock.yaml`, `apps`, and `packages`:

```powershell
Get-Location
Get-ChildItem
```

Install the exact dependency versions recorded in the lockfile:

```powershell
pnpm install --frozen-lockfile
```

The frozen install should not change the lockfile. If it fails, first confirm
that you are on a branch with a matching `pnpm-lock.yaml`; do not delete or
regenerate the lockfile just to get past the error.

## 3. Configure the hosted Supabase connection

You can start the app shell without Supabase values, but the
`/api/health/supabase` check and future Supabase features require them.

### Get the project values

Ask the team lead for the **development** project's:

- Project URL, usually in the form `https://<project-ref>.supabase.co`
- Public anon key or publishable key

These are public client configuration values. Do not use a `service_role` or
secret key. Never put a privileged key in a `NEXT_PUBLIC_*` variable, source
code, chat, or a committed file. Database access must be protected by
appropriate Row Level Security (RLS) policies.

### Create your local environment file

Run this from the repository root. It copies the
[environment example](../apps/web/.env.example) only if you do not already
have a local file:

```powershell
if (-not (Test-Path .\apps\web\.env.local)) {
  Copy-Item .\apps\web\.env.example .\apps\web\.env.local
}
notepad .\apps\web\.env.local
```

Replace the example values with the values for the team's hosted development
project:

```dotenv
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-public-anon-or-publishable-key
```

Save the file. Do not add quotes unless the value itself requires them. The
variable name remains `NEXT_PUBLIC_SUPABASE_ANON_KEY` whether the dashboard
provides an anon key or a publishable key. `NEXT_PUBLIC_API_BASE_URL` is the
public origin of the future backend service; the default local address is
`http://localhost:3001`. The web shell can run without the API service. No
business API endpoints exist until the backend team initializes `apps/api`.

The root `.gitignore` excludes `.env.local`. Keep your real local values there;
do not replace the placeholders in `apps/web/.env.example` with project
credentials. If you change `.env.local` while the app is running, stop and
restart the development server so Next.js reads the new values.

### Configure a deployed environment

When deploying the app, add these same two variable names in the hosting
platform's environment-variable settings:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_API_BASE_URL`

Use the development project's values for development or preview deployments,
and the separate production project's values for production. Set the API base
URL to the matching deployed backend origin. Redeploy after changing
deployment environment variables so the application picks them up.
Never add a service-role or secret key to these settings under a
`NEXT_PUBLIC_*` name.

## 4. Start the web app

From the repository root:

```powershell
pnpm dev
```

Leave this terminal open while you use the app. The workspace command prepares
the Swagger UI assets before starting Next.js; use this command rather than
running `next dev` directly.
The separate API is not implemented yet, so nothing is expected to be
listening on port 3001.

Open these URLs in your browser:

| Purpose                            | URL                                                                                    |
| ---------------------------------- | -------------------------------------------------------------------------------------- |
| Dewem home page                    | [http://localhost:3000](http://localhost:3000)                                         |
| Swagger interactive API docs       | [http://localhost:3000/api-docs](http://localhost:3000/api-docs)                       |
| OpenAPI JSON                       | [http://localhost:3000/api/openapi.json](http://localhost:3000/api/openapi.json)       |
| App liveness check                 | [http://localhost:3000/api/health](http://localhost:3000/api/health)                   |
| Hosted Supabase connectivity check | [http://localhost:3000/api/health/supabase](http://localhost:3000/api/health/supabase) |

If Next.js reports that port 3000 is already in use, it may start on a different
port. Use the URL and port printed in the terminal.

## 5. Verify the setup

### Check the app

1. Visit the home page and confirm the Dewem shell loads.
2. Visit `/api-docs` and confirm the system endpoints are listed.
3. Visit `/api/health`. Expected response: HTTP `200` and:

   ```json
   { "status": "ok" }
   ```

### Check Supabase connectivity

Visit `/api/health/supabase` after configuring the environment file. If the
project URL and key are valid and the hosted Auth service is reachable, the
expected response is HTTP `200`:

```json
{ "status": "ok" }
```

If the hosted Auth service cannot be reached or returns an error, the endpoint
returns HTTP `503`:

```json
{ "status": "unavailable" }
```

If the environment variables are missing, the endpoint reports a server
configuration error instead. Check the names and values in
`apps/web/.env.local`, save the file, and restart `pnpm dev`.

This check only contacts the hosted Supabase Auth health endpoint. It does not
query application tables, test database permissions, or verify RLS policies.
There are no Dewem business tables or sign-in flows in the current
foundation.

After setup, follow the step-by-step [testing guide](./TESTING-GUIDE.md).

## 6. Run project quality checks

Stop the development server with Ctrl+C before building, so development and
production processes do not compete for the same Next.js output directory.
From the repository root, run:

```powershell
pnpm lint
pnpm typecheck
pnpm format:check
pnpm build
```

All commands should finish successfully. To format files after making changes:

```powershell
pnpm format
```

The production build does not prove that the configured hosted Supabase
project is reachable; use `/api/health/supabase` for that check.

### Optional: run the production build locally

After `pnpm build` succeeds, start the production server:

```powershell
pnpm --filter @dewem/web exec next start --port 3000
```

Visit the URLs in the previous section, then press Ctrl+C to stop the server.

## 7. Supabase database change workflow

The Supabase Dashboard is the hosted database management interface. There is
no local database, Supabase CLI, or Docker workflow in this repository.

When schema work is introduced:

1. Create a reviewed, timestamped SQL file under `supabase/migrations/`.
2. Have the change reviewed before applying it to the shared hosted project.
3. Apply the approved SQL through the Supabase Dashboard SQL Editor.
4. Verify the result in the dashboard and keep the committed migration file
   aligned with the change that was applied.
5. Update `packages/database/src/database.types.ts` when application tables
   are added.
6. Design and test RLS policies before exposing user data to browser clients.

Do not make undocumented dashboard-only schema changes. Keep SQL changes
reviewed and protect application data with appropriate RLS policies. The API
handoff is described in [apps/api/README.md](../apps/api/README.md).

## 8. Repository map and where to make changes

```text
apps/web/                 Next.js frontend and web-specific endpoints
apps/web/src/app/page.tsx Shared Dewem workspace shell based on shadcn sidebar-07
apps/web/src/app/train/ Training page
apps/web/src/app/nutrition/ Nutrition page
apps/web/src/app/progress/ Progress page
apps/web/src/app/profile/ Profile page
apps/web/src/components/app-sidebar.tsx  Shared sidebar and navigation
apps/web/src/components/workspace-shell.tsx Shared responsive shell and theme switch
apps/web/src/components/ui/ shadcn/ui components used by the web app
apps/api/                 Backend handoff; README only until service setup
packages/auth/            Shared Supabase identity/session helpers
packages/config/          Shared TypeScript, ESLint, and Prettier configs
packages/database/        Supabase clients and database TypeScript types
packages/ui/              Shared UI utilities and component foundation
packages/utils/           Framework-independent helpers
packages/validators/      Reusable Zod validation schemas
supabase/migrations/      Reviewed SQL changes for the hosted project
docs/                     Architecture, setup, database, and team guides
```

- **Pages and web-specific endpoints:** `apps/web/src/app`. Keep these routes
  focused on rendering and web health/documentation endpoints.
- **Business API:** `apps/api`. The API service is not implemented yet; the
  backend team documents its framework and commands in `apps/api/README.md`.
- **Feature code:** as features grow, organize related code under
  `apps/web/src/features/<feature>`.
- **Shared UI:** `packages/ui` exports reusable controls and cross-feature
  patterns. Keep feature-specific screens and workspace navigation in the app.
- **Theme tokens:** `apps/web/src/app/globals.css` is the source of truth for
  app colors, typography, and shared spacing utilities; Tailwind scans the UI
  package sources from there.
- **Web shell and shadcn components:** extend the shared sidebar at
  `apps/web/src/components/app-sidebar.tsx`; reusable generated components live
  in `apps/web/src/components/ui`. To add a shadcn component, run
  `npx shadcn@latest add <component>` from `apps/web`. Do not create a
  separate navigation shell for each feature.
- **Main pages:** `/`, `/train`, `/nutrition`, `/progress`, and `/profile`.
  The shared workspace shell provides desktop sidebar navigation, mobile
  bottom tabs, and a persistent light/dark theme toggle.
- **Supabase clients and types:** `packages/database`.
- **Authentication helpers:** `packages/auth`. Authentication establishes
  identity; server operations still need resource-level authorization.
- **Reusable validation:** `packages/validators`; keep one-off schemas close
  to their feature.
- **Frontend API requests:** use `getApiUrl()` from
  `apps/web/src/lib/api-client.ts` so requests use `NEXT_PUBLIC_API_BASE_URL`.
  This configures the API origin; no business endpoints exist yet.
- **Web system documentation:** web health routes and their OpenAPI listing
  are served by `apps/web`. Coordinate the future business API's OpenAPI
  contract with the backend team.
- **Database changes:** follow the migration process in
  [the Supabase migrations guide](../supabase/migrations/README.md).

Shared packages must not import from `apps/web`. Keep business logic and data
access out of presentation components where practical.

## 9. Team workflow

Each team member should work on a separate branch. Do not make feature changes
directly on `main`. Push your branch to GitHub and open a pull request; after
the change is reviewed and checks pass, merge the pull request into `main`.
This keeps the shared `main` branch stable and makes it easier for teammates
to review each other's work.

### Create your own branch

Run these commands from the repository root in PowerShell. Replace
`feature/short-description` with a brief name for your change, for example
`feature/profile-page` or `fix/mobile-navigation`.

First make sure you have no uncommitted changes, then update your local `main`
branch:

```powershell
git status
git switch main
git pull --ff-only origin main
```

Create and switch to your own branch:

```powershell
git switch -c feature/short-description
```

You are now working on that branch. Check the current branch at any time with:

```powershell
git branch --show-current
```

If Git says there are uncommitted changes when you try to switch branches,
commit them on your current branch first or ask a teammate for help. Do not
discard changes you still need.

### Save your work and open a pull request

When your change is ready:

1. Review the files you changed:

   ```powershell
   git status
   ```

2. Run the project checks in [step 6](#6-run-project-quality-checks), and fix
   any failures.
3. Stage the intended files. Replace the path with the file or folder you
   actually changed; do not stage `.env.local` or credentials:

   ```powershell
   git add <path-to-changed-files>
   ```

4. Commit with a short description:

   ```powershell
   git commit -m "Describe your change"
   ```

5. Push your branch to GitHub. Use the same branch name you created above:

   ```powershell
   git push --set-upstream origin feature/short-description
   ```

6. On GitHub, open a pull request with `main` as the **base** branch and your
   feature branch as the **compare** branch. Describe what changed and include
   the checks you ran.
7. Ask a teammate to review it. Once required reviews and automated checks
   pass, merge the pull request into `main` using the repository's GitHub
   workflow. Do not push directly to `main`.

After the pull request is merged, update your local `main` branch before
starting another task:

```powershell
git switch main
git pull --ff-only origin main
```

You can optionally delete the finished local branch:

```powershell
git branch -d feature/short-description
```

Always follow the repository's branch protection and review rules if they are
stricter than these instructions. Never commit `.env.local`, service-role
keys, or other credentials.

## Troubleshooting

### `pnpm` is not recognized

Check that Node.js is installed, then enable the repository's pinned pnpm with
Corepack as described in [step 1](#1-install-the-prerequisites). If PowerShell
blocks the `pnpm` script, try `pnpm.cmd` in the same commands.

### The frozen install fails

Confirm that you are at the repository root and that your branch includes its
matching `pnpm-lock.yaml`. Do not delete the lockfile. If `package.json` was
intentionally changed, the dependency change and updated lockfile should be
reviewed together.

### The app does not start or reports a missing package

Confirm you ran `pnpm install --frozen-lockfile` from the repository root.
Check the terminal output for the first error rather than repeatedly
reinstalling dependencies.

### The Supabase endpoint returns `503`

Check that `NEXT_PUBLIC_SUPABASE_URL` is the hosted project's URL and that
`NEXT_PUBLIC_SUPABASE_ANON_KEY` contains its public anon/publishable key.
Confirm the hosted project is available, then restart `pnpm dev`. Do not
substitute a service-role key.

### The Supabase endpoint reports a configuration error

Confirm both variables exist in `apps/web/.env.local`, are spelled exactly as
shown in `.env.example`, and have no placeholder values. Restart Next.js after
editing the file.

### Port 3000 is occupied

Stop the other development server, or use the alternate port Next.js reports
when it starts. Open the URL printed in the terminal.

### Swagger UI assets are missing

Stop the server and run `pnpm dev` from the repository root. The workspace
script copies the required assets before starting Next.js.

## More information

- [Project README](../README.md)
- [Beginner-friendly architecture guide](./ARCHITECTURE-GUIDE.md)
- [After-setup testing guide](./TESTING-GUIDE.md)
