# Database migrations

SQL migrations for the hosted Supabase project, applied in filename order. Name new files `<YYYYMMDDHHMMSS>_<snake_case_name>.sql`.

## Running migrations

Run these from the repository root. They use `DATABASE_URL` from `apps/api/.env`.

| Command                   | What it does                                                                            |
| ------------------------- | --------------------------------------------------------------------------------------- |
| `pnpm db:status`          | Lists applied, pending and modified migrations. Read-only.                              |
| `pnpm db:migrate:dry-run` | Applies pending migrations and runs their checks, then rolls everything back.           |
| `pnpm db:migrate`         | Applies pending migrations, each in its own transaction.                                |
| `pnpm db:test`            | Runs the check scripts in `supabase/tests/` for applied migrations. Always rolled back. |

Applied migrations are recorded in `app_migrations.schema_migrations` with a checksum. Never edit a migration after it has been applied: the runner refuses to continue. Add a new migration instead.

Before running `pnpm db:migrate` on the shared project, try `pnpm db:migrate:dry-run` and get the migration reviewed. Do not make undocumented dashboard-only schema changes.

Update `packages/database/src/database.types.ts` in the same change as a migration. This project does not use Supabase CLI type generation or a local Supabase stack.

## Checks

Each migration can have a matching check script in `supabase/tests/`, named `<same timestamp>_<name>.test.sql`. It runs inside a transaction that is rolled back, so it leaves no data behind, and ends with the notice "all checks passed" or stops at the first failed check. You can also paste a check script into the Supabase SQL Editor.

## Routines data model

See [docs/ROUTINES-DATA-MODEL.md](../../docs/ROUTINES-DATA-MODEL.md) for the `public.routines` columns, the exercise item shape, equipment values, the starter seed and example queries.

## User settings

`public.user_settings` holds each account's settings, for now only `time_zone` (an IANA name, `UTC` by default). It decides on which day "today" and a completed workout fall. An account without a row uses the defaults. Users can read, add and change only their own row.

## Nutrition data model

See [docs/NUTRITION-DATA-MODEL.md](../../docs/NUTRITION-DATA-MODEL.md) for `public.foods`, `public.meal_entries`, `public.calorie_inputs` and `public.calorie_targets`: serving units, unknown nutrients, the calorie target rules, the seeded foods and access rules.
