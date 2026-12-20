# Routines data model

Migrations: `20261216120000_create_routines.sql` (table) and `20261220100000_add_routine_equipment_and_seed.sql` (equipment filter and starter content). Validation lives in `packages/validators/src/routines.ts`.

## `public.routines`

| Column                     | Type             | Notes                                                                        |
| -------------------------- | ---------------- | ---------------------------------------------------------------------------- |
| `id`                       | uuid             | Primary key.                                                                 |
| `title`                    | text             | Required, trimmed, 1–120 characters.                                         |
| `description`              | text             | Required, trimmed, 1–2000 characters.                                        |
| `level`                    | `training_level` | `beginner`, `intermediate`, `advanced`. Library filter.                      |
| `goal`                     | `fitness_goal`   | `weight_loss`, `muscle_building`, `strength`, `endurance`, … Library filter. |
| `duration_minutes`         | smallint         | 5–240.                                                                       |
| `exercises`                | jsonb            | Ordered array of 1–50 exercise items (below). Array order is the order.      |
| `equipment`                | text[]           | Not null, default `{}`. Values from the set below. Library filter.           |
| `status`                   | `routine_status` | `draft` or `published`. Inserts are always drafts (trigger).                 |
| `published_at`             | timestamptz      | Set by trigger on publication; null for drafts.                              |
| `created_by`, `updated_by` | uuid → profiles  | Audit; may be null.                                                          |
| `created_at`, `updated_at` | timestamptz      |                                                                              |

Changes are logged in `public.routine_events`. Members read published rows only; admins write.

## Exercise item

```json
{
  "name": "Goblet squat",
  "sets": 3,
  "reps": 10,
  "durationSeconds": 30,
  "restSeconds": 90,
  "notes": "…"
}
```

`name` (1–100 chars) and `sets` (1–20) are required. At least one of `reps` (1–100) or `durationSeconds` (5–3600) is required. `restSeconds` (0–600) and `notes` (≤500 chars) are optional. No other keys.

## Equipment values

`none`, `dumbbells`, `kettlebell`, `resistance_band`, `barbell`, `pull_up_bar`, `bench`, `mat`. Enforced by the `routines_equipment_allowed` check and by `equipmentSchema` / `EQUIPMENT` in `@dewem/validators`. `none` marks a routine that needs nothing and cannot be combined with other values (check and validator); `[]` means unspecified. The partial GIN index `routines_equipment_idx` covers published rows.

## Starter seed

Seven published routines with fixed ids `5eed0000-0000-4000-8000-00000000000N` (N = 1–7), inserted once (`on conflict do nothing`):

| N   | Title                         | Goal            | Level        | Min | Equipment        |
| --- | ----------------------------- | --------------- | ------------ | --- | ---------------- |
| 1   | Bodyweight Fat-Burn Circuit   | weight_loss     | beginner     | 25  | none             |
| 2   | Dumbbell Muscle Builder       | muscle_building | intermediate | 50  | dumbbells, bench |
| 3   | Barbell Strength Fundamentals | strength        | advanced     | 70  | barbell, bench   |
| 4   | Kettlebell Conditioning       | endurance       | intermediate | 30  | kettlebell       |
| 5   | Resistance Band Full Body     | general_fitness | beginner     | 35  | resistance_band  |
| 6   | Morning Mobility Flow         | mobility        | beginner     | 15  | mat              |
| 7   | Pull-Up Bar Upper Body        | muscle_building | advanced     | 40  | pull_up_bar, mat |

The check script is `supabase/tests/20261220100000_add_routine_equipment_and_seed.test.sql`.

## Example queries

```sql
-- Published library, newest first, filtered by goal and level.
select id, title, duration_minutes from public.routines
where status = 'published' and goal = 'muscle_building' and level = 'advanced'
order by published_at desc;

-- Routines that need only what the member owns (every required item is owned).
select title, equipment from public.routines
where status = 'published' and equipment <@ array['dumbbells', 'bench', 'none'];

-- Routines that use a kettlebell.
select title from public.routines
where status = 'published' and equipment && array['kettlebell'];

-- Exercises of one routine, in order.
select e.ord, e.item ->> 'name' as exercise, e.item ->> 'sets' as sets
from public.routines r, jsonb_array_elements(r.exercises) with ordinality as e(item, ord)
where r.id = '5eed0000-0000-4000-8000-000000000002'
order by e.ord;
```
