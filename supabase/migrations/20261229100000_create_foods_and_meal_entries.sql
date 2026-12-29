-- Foods and meal entries for Sprint 3.
--
-- * public.foods: the shared food catalogue. Each food states its nutrients for one serving
--   basis (serving_size + serving_unit), for example "per 100 g" or "per 1 piece".
-- * public.meal_entries: what a user ate, linked to a food and the quantity consumed.
--
-- Rules the database enforces:
--   * Calories are always known. A macro that is not known is NULL, never 0, so totals can
--     say that they are incomplete.
--   * An entry's unit is always its food's serving unit (composite foreign key), so
--     quantity / serving_size is always a valid ratio. No unit conversion is ever needed.
--   * Entries belong to one account: users can only read and change their own, and can never
--     hand an entry to another user.
--   * Members read the catalogue but cannot write it.
--
-- Totals are never stored. They are calculated from the entries, so they cannot go stale.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

create type public.food_unit as enum ('g', 'ml', 'piece');
comment on type public.food_unit is
  'Units a food is measured in: grams, millilitres, or whole pieces (an egg, a banana).';

create type public.meal_type as enum ('breakfast', 'lunch', 'dinner', 'snacks');
comment on type public.meal_type is 'The meal of the day an entry belongs to.';

-- ---------------------------------------------------------------------------
-- Foods
-- ---------------------------------------------------------------------------

create table public.foods (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  -- The nutrients below are for this much of the food.
  serving_size numeric(8, 2) not null,
  serving_unit public.food_unit not null,
  calories_kcal numeric(8, 2) not null,
  -- NULL means "not known".
  protein_g numeric(8, 2),
  carbs_g numeric(8, 2),
  fat_g numeric(8, 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint foods_name_valid
    check (name = btrim(name) and char_length(name) between 1 and 120),
  -- The upper bounds also refuse NaN, which Postgres sorts above every number.
  constraint foods_serving_size_range check (serving_size > 0 and serving_size <= 10000),
  constraint foods_calories_range check (calories_kcal >= 0 and calories_kcal <= 10000),
  constraint foods_protein_range check (protein_g >= 0 and protein_g <= 1000),
  constraint foods_carbs_range check (carbs_g >= 0 and carbs_g <= 1000),
  constraint foods_fat_range check (fat_g >= 0 and fat_g <= 1000),
  -- Macros cannot weigh more than the food itself (5% is left for rounded labels).
  constraint foods_macros_fit_serving
    check (
      serving_unit <> 'g'
      or coalesce(protein_g, 0) + coalesce(carbs_g, 0) + coalesce(fat_g, 0)
         <= serving_size * 1.05
    ),
  -- Target of the meal_entries foreign key that keeps units consistent.
  constraint foods_id_serving_unit_key unique (id, serving_unit)
);
comment on table public.foods is
  'Shared food catalogue. Nutrients are per serving_size serving_unit; a NULL macro is unknown.';

-- The same food cannot be listed twice under different capitalization.
create unique index foods_name_unique_idx on public.foods (lower(name));

create trigger foods_set_updated_at
  before update on public.foods
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Meal entries
-- ---------------------------------------------------------------------------

create table public.meal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  food_id uuid not null,
  quantity numeric(8, 2) not null,
  quantity_unit public.food_unit not null,
  meal_type public.meal_type not null,
  -- The user's local calendar day, chosen by the client. Not a timestamp on purpose: a
  -- meal stays on the day it was logged for, whatever the time zone.
  eaten_on date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint meal_entries_quantity_range check (quantity > 0 and quantity <= 10000),
  constraint meal_entries_eaten_on_range
    check (eaten_on between date '2000-01-01' and date '9999-12-31'),
  -- The unit must be the food's own. ON DELETE RESTRICT: removing a food must never
  -- silently remove meals from someone's history.
  constraint meal_entries_food_unit_fkey
    foreign key (food_id, quantity_unit)
    references public.foods (id, serving_unit) on delete restrict
);
comment on table public.meal_entries is
  'Meals logged by each user: a food, the quantity consumed and the day. Users manage only their own rows.';

-- "My meals for this day."
create index meal_entries_user_day_idx
  on public.meal_entries (user_id, eaten_on desc, created_at);

-- Keeps the foreign key check on foods fast.
create index meal_entries_food_id_idx on public.meal_entries (food_id);

create trigger meal_entries_set_updated_at
  before update on public.meal_entries
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Privileges and row-level security
-- ---------------------------------------------------------------------------

revoke all on public.foods from anon, authenticated;
grant select on public.foods to authenticated;

alter table public.foods enable row level security;

create policy "Signed-in users can read foods"
  on public.foods for select to authenticated
  using (true);

revoke all on public.meal_entries from anon, authenticated;
grant select, delete on public.meal_entries to authenticated;
grant insert (user_id, food_id, quantity, quantity_unit, meal_type, eaten_on)
  on public.meal_entries to authenticated;
-- The id, owner and timestamps can never be changed by a user.
grant update (food_id, quantity, quantity_unit, meal_type, eaten_on)
  on public.meal_entries to authenticated;

alter table public.meal_entries enable row level security;

create policy "Users can read their own meal entries"
  on public.meal_entries for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can add their own meal entries"
  on public.meal_entries for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can change their own meal entries"
  on public.meal_entries for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can remove their own meal entries"
  on public.meal_entries for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Representative foods
-- ---------------------------------------------------------------------------

-- Typical generic values, rounded. Documented in docs/NUTRITION-DATA-MODEL.md.
insert into public.foods
  (id, name, serving_size, serving_unit, calories_kcal, protein_g, carbs_g, fat_g)
values
  ('f00d0000-0000-4000-8000-000000000001', 'Chicken breast, cooked', 100, 'g', 165, 31, 0, 3.6),
  ('f00d0000-0000-4000-8000-000000000002', 'Salmon, cooked', 100, 'g', 206, 22.1, 0, 12.4),
  ('f00d0000-0000-4000-8000-000000000003', 'White rice, cooked', 100, 'g', 130, 2.7, 28.2, 0.3),
  ('f00d0000-0000-4000-8000-000000000004', 'Lentils, cooked', 100, 'g', 116, 9, 20.1, 0.4),
  ('f00d0000-0000-4000-8000-000000000005', 'Rolled oats, dry', 100, 'g', 379, 13.2, 67.7, 6.5),
  ('f00d0000-0000-4000-8000-000000000006', 'Broccoli, cooked', 100, 'g', 35, 2.4, 7.2, 0.4),
  ('f00d0000-0000-4000-8000-000000000007', 'Whole milk', 100, 'ml', 63, 3.3, 4.9, 3.4),
  ('f00d0000-0000-4000-8000-000000000008', 'Olive oil', 100, 'ml', 807, 0, 0, 91.3),
  ('f00d0000-0000-4000-8000-000000000009', 'Egg, boiled, large', 1, 'piece', 78, 6.3, 0.6, 5.3),
  ('f00d0000-0000-4000-8000-000000000010', 'Banana, medium', 1, 'piece', 105, 1.3, 27, 0.4)
on conflict do nothing;
