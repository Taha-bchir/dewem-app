# Dewem

[![CI](https://github.com/Taha-Bchir-Horizon/dewem-app/actions/workflows/ci.yml/badge.svg)](https://github.com/Taha-Bchir-Horizon/dewem-app/actions/workflows/ci.yml)

Dewem is a mobile-first fitness and coaching product concept. This repository provides its web application and shared-service foundation; it intentionally does not implement product flows yet.

## Technology

- **Workspace:** pnpm + Turborepo
- **Web:** Next.js App Router, React, TypeScript
- **UI foundation:** Tailwind CSS and shadcn/ui-compatible configuration
- **Navigation and theme:** Shared desktop sidebar, mobile bottom navigation,
  and persistent light/dark mode toggle
- **API backend:** A separate service planned under `apps/api` (framework not selected yet)
- **Web backend-for-frontend:** Next.js Route Handlers for web-specific endpoints
- **Data and identity:** Supabase (PostgreSQL, Auth, and Storage when needed)
- **Validation:** Zod
- **Quality:** ESLint, Prettier, strict TypeScript

## Repository layout

```text
apps/
  web/                 Next.js frontend and web-specific endpoints
    src/components/app-sidebar.tsx  Shared sidebar-based application shell
    src/components/ui/              Shared shadcn/ui building blocks
    src/app/train/                   Training page
    src/app/nutrition/               Nutrition page
    src/app/progress/                Progress page
    src/app/profile/                 Profile page
  api/                 Reserved backend-service handoff; README only for now
packages/
  auth/                Shared Supabase session and authorization helpers
  config/              Shared TypeScript, ESLint, and Prettier configuration
  database/            Supabase clients, database types, and integration
  ui/                  Shared UI utilities and shadcn/ui foundation
  utils/               Small framework-independent utilities
  validators/          Reusable Zod validation schemas
supabase/
  migrations/          Versioned SQL changes for the hosted project
docs/
  ARCHITECTURE-GUIDE.md Beginner-friendly architecture guide
  SETUP.md             Team onboarding and environment setup
  TESTING-GUIDE.md     Manual and automated app testing after setup
```

The existing visual mockups and preview are preserved separately in the sibling `HTML Tmeplate` directory and are not part of this workspace.

## Prerequisites

- Node.js 22.12 or later
- pnpm 10.33 or later
- Access to the team's Supabase project for integration work

## Getting started

Install workspace dependencies from the repository root:

```sh
pnpm install
```

Copy `apps/web/.env.example` to `apps/web/.env.local`. Set `NEXT_PUBLIC_API_BASE_URL` to the backend URL (defaults to `http://localhost:3001`) and, when needed, set the hosted Supabase project URL and public anon/publishable key. These browser-safe Supabase values are not service-role credentials. The API service has not been implemented yet; the frontend shell can run without it. Supabase is hosted; no local stack or Docker is used.

Start the web application:

```sh
pnpm dev
```

The web app is available at [http://localhost:3000](http://localhost:3000).

New team members should start with the [team setup guide](docs/SETUP.md), then use the [beginner-friendly architecture guide](docs/ARCHITECTURE-GUIDE.md) and [app testing guide](docs/TESTING-GUIDE.md).

The web app's system documentation is available at [http://localhost:3000/api-docs](http://localhost:3000/api-docs), with its OpenAPI document at [http://localhost:3000/api/openapi.json](http://localhost:3000/api/openapi.json). These web health routes are not the separate business API. The frontend API base URL is configured with `NEXT_PUBLIC_API_BASE_URL`; use `getApiUrl()` from `apps/web/src/lib/api-client.ts` when adding frontend requests. The backend team can select its framework and initialize `apps/api` independently.

The home page uses the shared shadcn `sidebar-07` shell as the starting
workspace for frontend development. Extend the existing sidebar and navigation
instead of creating a separate app shell for each feature.

## Workspace commands

| Command             | Purpose                                             |
| ------------------- | --------------------------------------------------- |
| `pnpm dev`          | Start the Next.js app in development mode           |
| `pnpm build`        | Build workspace packages and the web app with Turbo |
| `pnpm lint`         | Run ESLint across workspace packages                |
| `pnpm typecheck`    | Run TypeScript checks across the workspace          |
| `pnpm format`       | Format tracked and source files with Prettier       |
| `pnpm format:check` | Check formatting without changing files             |
| `pnpm dev:api`      | Start the backend API in development mode           |
| `pnpm test`         | Run the automated tests                             |
| `pnpm db:status`    | List applied and pending database migrations        |
| `pnpm db:migrate`   | Apply pending database migrations                   |

## Code style and CI

Every pull request and every push to `main` runs [CI](.github/workflows/ci.yml): format check, lint, typecheck, tests and build. A failed step shows as a red check on the pull request; open it to see which step failed. Run the same checks locally with `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build`.

To keep formatting identical on every machine:

- Prettier and its plugin are pinned to exact versions. Use `pnpm format`, or the Prettier VS Code extension, which the workspace settings point at the repository's Prettier.
- `.gitattributes` checks out every text file with LF line endings, whatever your Git `core.autocrlf` setting.
- `pnpm-lock.yaml` is written by pnpm only; Prettier ignores it.

## Environment and secrets

The web app currently needs only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. The public anon key is intended for browser use and must be protected by database Row Level Security policies when application tables are introduced. Never add a Supabase service-role key to a `NEXT_PUBLIC_*` variable or expose it to client code. No service-role key is needed for this foundation.

## Scope and next steps

This repository contains an application shell and shared integration foundations, not Dewem's business features. The separate API service, business-specific tables, policies, seed data, authentication screens, dashboards, and PWA functionality are intentionally postponed. See [docs/ARCHITECTURE-GUIDE.md](docs/ARCHITECTURE-GUIDE.md), [docs/SETUP.md](docs/SETUP.md), and [docs/TESTING-GUIDE.md](docs/TESTING-GUIDE.md) before extending the workspace.
