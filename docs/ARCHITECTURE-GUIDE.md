# Dewem Architecture: A Beginner-Friendly Guide

This guide explains how the main parts of Dewem fit together without
assuming prior experience with monorepos, Next.js, or Supabase. For setup
instructions, start with [SETUP.md](./SETUP.md).

## The short version

Dewem is one repository containing a web application, a reserved folder for a
separate API service, and reusable code packages. The web application uses
Next.js; the API framework has not been chosen yet. Supabase is a hosted
service planned for authentication, PostgreSQL, and file storage when those
features are introduced.

```mermaid
flowchart LR
    Person[Team member or user] --> Browser
    Browser --> Web[apps/web<br/>Next.js pages and UI]
    Web --> API[apps/api<br/>Backend API, framework TBD]
    API --> Shared[Shared packages<br/>auth, database, validators, utils]
    Shared --> Supabase[Hosted Supabase<br/>Auth and PostgreSQL]
    Web --> WebHealth[Next.js web health routes]
    Web --> UI[packages/ui<br/>shared UI foundation]
```

The diagram shows the intended boundaries. Not every future feature or data
flow has been implemented yet.

## What does "monorepo" mean?

A **monorepo** is a single Git repository that holds multiple related
applications and packages. Dewem uses **pnpm workspaces** to install and link
them, and **Turborepo** to run commands such as linting, type checking, and
builds across the workspace.

This gives the team one place to manage the app and shared code. Packages can
be reused without copying code between folders. The workspace does not mean
that every folder is one application: `apps/web` is the deployable web app,
while `packages/*` hold code it can reuse.

## The important folders

```text
apps/
  web/                 Next.js frontend and web-specific endpoints
    src/components/app-sidebar.tsx  Shared sidebar-based application shell
    src/components/ui/              Shared shadcn/ui components
    src/app/train/                   Training page
    src/app/nutrition/               Nutrition page
    src/app/progress/                Progress page
    src/app/profile/                 Profile page
  api/                 Backend API handoff (README only, not implemented)
packages/
  auth/                Shared helpers for Supabase user identity
  config/              Shared TypeScript, ESLint, and Prettier settings
  database/            Supabase clients and database TypeScript types
  ui/                  Shared UI utilities and component foundation
  utils/               Small general-purpose helpers
  validators/          Reusable Zod input-validation schemas
supabase/
  migrations/          Reviewed SQL changes intended for hosted Supabase
docs/                  Setup, architecture, and testing guides
```

### `apps/web`: the web frontend

This is the website users open in their browser. It contains the Next.js App
Router and its pages. A small number of web-specific Route Handlers remain for
web liveness, Supabase connectivity, and OpenAPI documentation; these are not
the future business API.

- `apps/web/src/lib/api-client.ts` builds backend request URLs using
  `NEXT_PUBLIC_API_BASE_URL`.
- Future product operations should call the separate API service rather than
  being implemented as business Route Handlers or Server Actions in the web
  app.
- Feature code can be organized under `apps/web/src/features/<feature>` as the
  product grows.

The home page uses the shared shadcn `sidebar-07` block as the starting app
shell. Its Dewem navigation lives in `apps/web/src/components/app-sidebar.tsx`;
reusable shadcn components live in `apps/web/src/components/ui`. Team members
should extend these shared patterns rather than creating a separate shell for
each feature.

The five main areas are real Next.js routes: `/`, `/train`, `/nutrition`,
`/progress`, and `/profile`. Desktop uses the shared sidebar; mobile uses a
bottom tab bar. The theme button switches between light and dark mode and
remembers the selected mode.

The app owns its presentation and design tokens in
`apps/web/src/app/globals.css`. Reusable controls and cross-feature patterns
belong in `packages/ui`; feature-specific screens and workspace navigation stay
in the web app.

### `apps/api`: the separate backend

This folder is the handoff point for the backend team. It currently contains
only a README: no API server, package manifest, framework, or runtime is
installed. HonoJS is a possible option, not a decision. The backend team can
choose its framework and initialize this app without changing the monorepo
approach.

The planned API will own business HTTP endpoints, server-side validation,
authentication and authorization decisions, and trusted data operations.
When the backend team adds a package manifest and tooling, include its scripts
in the root workspace/Turbo workflows and document how to run it.

### `packages/`: code reused by the app

Each package has one job:

- `auth` provides common helpers for identifying a signed-in Supabase user.
  Knowing a user's identity is not the same as checking whether they may access
  a particular record.
- `database` creates typed Supabase clients and holds generated or maintained
  database types. Browser-safe clients use only the public project URL and
  anon/publishable key.
- `validators` holds Zod schemas for checking that input has the expected
  shape. Validation does not replace authorization.
- `ui` and `utils` hold reusable presentation and general-purpose helpers.
- `config` keeps shared tool settings consistent across packages.

Shared packages may be used by the app, but should not import app-specific
features from `apps/web`. This keeps dependencies flowing in one understandable
direction.

### `supabase/migrations`: database change history

There is no local Supabase stack in this project. SQL changes are kept as
reviewed files in `supabase/migrations/` and applied to the hosted project
through the Supabase Dashboard SQL Editor. Keep the files and hosted database
in sync; do not make undocumented dashboard-only schema changes.

No Dewem business tables, seed data, or Row Level Security policies are
included in the current foundation.

## How a future request should flow

For example, when a future feature submits a form to save data:

1. The web frontend builds a URL with `getApiUrl()` from
   `apps/web/src/lib/api-client.ts` and calls the API configured by
   `NEXT_PUBLIC_API_BASE_URL`.
2. The API validates the input, using shared Zod schemas where appropriate.
3. The API identifies the caller and checks authorization.
4. The API reads or writes data in the hosted Supabase project through
   server-side integration.
5. The API returns a documented response for the frontend to display.

This is the intended pattern, not a business feature currently implemented.
The API service itself is not runnable until the backend team chooses a stack
and adds its files. When business tables are added, use Row Level Security
(RLS) in Supabase as an additional database-level access control.

## Hosted Supabase and credentials

Each developer's local API can connect to the team's shared hosted development
project once the backend implements that integration. Project URL and public
anon/publishable key are configured in that developer's ignored
`apps/web/.env.local` for the current web foundation; future backend
configuration requirements should be documented by its team. Production
should use a separate Supabase project whose values are set in the hosting
platform's environment settings.

The public key is designed for client configuration; it is not permission to
read or change all database data. RLS policies must protect application data.
Never put a Supabase `service_role` or secret key in a `NEXT_PUBLIC_*` setting,
browser code, or a committed file.

## Why use a separate API app?

The team wants the web frontend and backend API to have clear ownership and
independent implementation choices. Keeping both under `apps/` retains one
pnpm/Turborepo monorepo while allowing the backend team to select its
framework, runtime, and deployment. The API folder is intentionally only a
README until those choices are made.

The frontend reads the backend origin from `NEXT_PUBLIC_API_BASE_URL`
(default `http://localhost:3001`). Configure the API's CORS allowlist for the
specific web origins when the service is implemented. Do not allow arbitrary
origins with credentials.

## What is intentionally future work?

The foundation prepares for future work without implementing product
functionality. Still to be designed and built are:

- Sign-in and account-management screens
- API framework, service implementation, and endpoint contracts
- Dewem-specific database tables, policies, and seed data
- Dashboards and fitness/coaching workflows
- File-storage buckets and access rules
- PWA manifest, service worker, offline behavior, and install experience
- A native mobile app, if the product later needs one

## Where to go next

- Follow [SETUP.md](./SETUP.md) to install and configure the project.
- Follow [TESTING-GUIDE.md](./TESTING-GUIDE.md) to check it after setup.
- Review the root [README](../README.md) for workspace commands and project
  scope.
