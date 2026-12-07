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

Run these from `apps/api`. From the repository root, `pnpm build`, `pnpm typecheck` and `pnpm lint` run them for every package.

| Command          | What it does                                       |
| ---------------- | -------------------------------------------------- |
| `pnpm dev`       | Runs `src/index.ts` with `tsx` in watch mode.      |
| `pnpm build`     | Bundles the server into `dist/index.js` with tsup. |
| `pnpm start`     | Runs the built server.                             |
| `pnpm typecheck` | Type-checks with `tsc`.                            |
| `pnpm lint`      | Lints with ESLint.                                 |

## Endpoints

| Method | Path         | Description                                                                                                          |
| ------ | ------------ | -------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/health`    | Checks that the server is running. Returns `status`, `uptime` and `timestamp`.                                       |
| `GET`  | `/health/db` | Runs `select 1` on Postgres. Returns 200 with `latencyMs` if it works, or 503 with an `error` message if it doesn't. |

You can send example requests from [test/health.http](test/health.http) with the REST Client extension in VS Code, or with a JetBrains IDE's built-in HTTP client.
