# Dewem Backend API

This folder is the handoff point for the backend team. It intentionally
contains no application code, package manifest, framework, or runtime setup.
The backend team can choose and document those details before initializing
the service. HonoJS is under consideration, but has not been selected or
installed.

## Planned responsibility

The separate API service will own Dewem's HTTP business endpoints, request
validation, authentication and authorization checks, and trusted data
operations. The web frontend in `apps/web` should call those endpoints for
future product features instead of implementing business APIs as Next.js
Route Handlers or accessing privileged data directly.

The existing Next.js health routes are still web-application checks. They are
not the new backend and remain in place until the backend team decides whether
it wants equivalent API-service health endpoints.

## Frontend connection

The web app reads the backend's public base URL from
`NEXT_PUBLIC_API_BASE_URL`. Local development defaults to
`http://localhost:3001`; configure a different URL in `apps/web/.env.local`
or in the hosting platform's environment settings as needed.

Frontend code should build API request URLs with
`getApiUrl()` from `apps/web/src/lib/api-client.ts`. This keeps the API origin
in one environment setting rather than scattering hostnames through UI code.
The URL is public configuration, not a credential.

When the backend is started, configure its CORS policy to allow the exact
frontend origins used in development and deployment. Do not enable broad
origins with credentials. Coordinate endpoint paths, error responses, auth
behavior, and OpenAPI documentation between the API and frontend teams.

## Workspace status

This directory is intentionally not a pnpm workspace package yet. Once the
backend team chooses a framework and runtime, it can add its own `package.json`,
TypeScript/lint configuration, scripts, tests, and workspace entry. Update the
root Turbo tasks and developer guides at that time; do not assume the API is
currently runnable.
