-- Daily calorie targets for Sprint 3.
--
-- * public.calorie_inputs: what a personal target depends on, entered by the user. The
--   goals come from public.user_fitness_goals.
-- * public.calorie_targets: the calculated target, one per user. Users can read their own
--   but never write it.
-- * public.calculate_calorie_target(): the calculation rules, all in one place. They are
--   explained, with their sources, in docs/NUTRITION-DATA-MODEL.md. To change one, replace
--   this function in a new migration and call public.refresh_calorie_target() for every row
--   of calorie_inputs.
--
-- Rules the database enforces:
--   * No target without every required input, for anyone under 18, or for anyone who needs
--     medical guidance on their diet.
--   * A target always matches its inputs: triggers recalculate it in the same transaction
--     that changes a goal or an input, and remove it when a required one is cleared.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

create type public.calculation_sex as enum ('female', 'male');
comment on type public.calculation_sex is
  'The variant of the energy formula to use. It has only these two; this is not a gender field.';

create type public.activity_level as enum
  ('sedentary', 'light', 'moderate', 'active', 'very_active');
comment on type public.activity_level is 'Usual weekly activity, from least to most.';

create type public.goal_pace as enum ('gentle', 'standard', 'fast');
comment on type public.goal_pace is 'How fast the user wants to lose weight or build muscle.';

create type public.calorie_formula as enum ('mifflin_st_jeor', 'katch_mcardle');
comment on type public.calorie_formula is
  'How the energy used at rest was estimated: from weight, height, age and sex, or from lean mass.';

create type public.calorie_limit as enum
  ('underweight', 'healthy_weight', 'older_adult', 'high_weight');
comment on type public.calorie_limit is
  'Why a target follows the goal less than the user asked for.';

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.calorie_inputs (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  -- The birth date and not the age, so the age never goes stale.
  birth_date date,
  sex public.calculation_sex,
  height_cm numeric(4, 1),
  weight_kg numeric(4, 1),
  activity_level public.activity_level,
  -- One answer for pregnancy, breastfeeding, eating disorders, and conditions or medicines
  -- that affect the diet. Only yes or no is stored, never which one it is.
  needs_medical_guidance boolean,
  -- These two refine the target and are never required.
  body_fat_percent numeric(3, 1),
  pace public.goal_pace,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- The upper bounds also refuse NaN and infinity.
  constraint calorie_inputs_birth_date_range
    check (birth_date between date '1900-01-01' and date '9999-12-31'),
  constraint calorie_inputs_height_range check (height_cm between 100 and 250),
  constraint calorie_inputs_weight_range check (weight_kg between 30 and 300),
  constraint calorie_inputs_body_fat_range check (body_fat_percent between 5 and 60)
);
comment on table public.calorie_inputs is
  'What the calorie target of each user is based on. Users manage only their own row.';

create trigger calorie_inputs_set_updated_at
  before update on public.calorie_inputs
  for each row execute function public.set_updated_at();

create table public.calorie_targets (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  calories_kcal integer not null,
  -- The steps that led to the target, so the app can explain it.
  formula public.calorie_formula not null,
  bmr_kcal integer not null,
  maintenance_kcal integer not null,
  goal_adjustment_percent smallint not null,
  limited_by public.calorie_limit,
  raised_to_minimum boolean not null,
  calculated_at timestamptz not null default now(),

  -- The most the accepted inputs can lead to is about 14300.
  constraint calorie_targets_calories_range check (calories_kcal between 1200 and 15000)
);
comment on table public.calorie_targets is
  'Calculated daily calorie target of each user. Written only by refresh_calorie_target().';

-- ---------------------------------------------------------------------------
-- Calculation rules
-- ---------------------------------------------------------------------------

-- Returns no row when a required input is missing, for anyone under 18, and for anyone who
-- needs medical guidance on their diet.
create function public.calculate_calorie_target(
  input public.calorie_inputs,
  goals public.fitness_goal[],
  on_day date
)
returns table (
  calories_kcal integer,
  formula public.calorie_formula,
  bmr_kcal integer,
  maintenance_kcal integer,
  goal_adjustment_percent smallint,
  limited_by public.calorie_limit,
  raised_to_minimum boolean
)
language plpgsql
immutable
set search_path = ''
as $$
declare
  age_years integer := extract(year from age(on_day, input.birth_date));
  bmi numeric := input.weight_kg / (input.height_cm / 100) ^ 2;
  pace public.goal_pace := coalesce(input.pace, 'standard');
  used_formula public.calorie_formula;
  bmr numeric;
  maintenance numeric;
  adjustment smallint := 0;
  limited public.calorie_limit;
  target integer;
  minimum integer;
begin
  if input.birth_date is null or input.sex is null or input.height_cm is null
     or input.weight_kg is null or input.activity_level is null
     or input.needs_medical_guidance is null or coalesce(cardinality(goals), 0) = 0
     or age_years < 18 or input.needs_medical_guidance then
    return;
  end if;

  -- 1. Energy used at rest. With a known body fat percentage, from the lean mass: two people
  --    of the same weight can have very different amounts of muscle.
  if input.body_fat_percent is null then
    used_formula := 'mifflin_st_jeor';
    bmr := 10 * input.weight_kg + 6.25 * input.height_cm - 5 * age_years
           + case input.sex when 'male' then 5 else -161 end;
  else
    used_formula := 'katch_mcardle';
    bmr := 370 + 21.6 * input.weight_kg * (100 - input.body_fat_percent) / 100;
  end if;

  -- 2. Energy used in a normal day.
  maintenance := bmr * case input.activity_level
    when 'sedentary' then 1.2
    when 'light' then 1.375
    when 'moderate' then 1.55
    when 'active' then 1.725
    when 'very_active' then 1.9
  end;

  -- 3. The goals, at the pace the user chose, within what is safe for this person. Weight
  --    loss and muscle building together cancel out; every other goal keeps the weight.
  if 'weight_loss' = any (goals) and 'muscle_building' = any (goals) then
    adjustment := 0;
  elsif 'weight_loss' = any (goals) then
    adjustment := case pace when 'gentle' then -10 when 'standard' then -15 else -20 end;
    if bmi < 18.5 then
      adjustment := 0;
      limited := 'underweight';
    elsif age_years >= 65 then
      adjustment := 0;
      limited := 'older_adult';
    elsif bmi < 25 and adjustment < -10 then
      adjustment := -10;
      limited := 'healthy_weight';
    end if;
  elsif 'muscle_building' = any (goals) then
    adjustment := case pace when 'gentle' then 5 when 'standard' then 10 else 15 end;
    -- A low body fat percentage shows that a high weight is muscle.
    if bmi >= 30 and coalesce(input.body_fat_percent, 100) >= 25 then
      adjustment := 0;
      limited := 'high_weight';
    end if;
  end if;

  -- 4. To the nearest 10 kcal, and never below the minimum.
  target := round(maintenance * (100 + adjustment) / 100, -1);
  minimum := case input.sex when 'male' then 1500 else 1200 end;

  return query select
    greatest(target, minimum), used_formula, round(bmr)::integer,
    round(maintenance)::integer, adjustment, limited, target < minimum;
end;
$$;

-- ---------------------------------------------------------------------------
-- Keeping targets up to date
-- ---------------------------------------------------------------------------

-- Recalculates one user's target: saves it, leaves it alone if nothing changed, or removes
-- it when it can no longer be calculated. Internal: users cannot call it.
create function public.refresh_calorie_target(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  result record;
begin
  -- Changes for one user take turns, so two at once can never leave a target that is based
  -- on half of them. No profile means the account is being deleted.
  perform 1 from public.profiles where id = target_user_id for no key update;
  if not found then
    return;
  end if;

  select calculated.* into result
  from public.calorie_inputs as input
  cross join lateral public.calculate_calorie_target(
    input,
    array(select goal from public.user_fitness_goals where user_id = target_user_id),
    (now() at time zone 'UTC')::date
  ) as calculated
  where input.user_id = target_user_id;

  if not found then
    delete from public.calorie_targets where user_id = target_user_id;
    return;
  end if;

  insert into public.calorie_targets as saved
    (user_id, calories_kcal, formula, bmr_kcal, maintenance_kcal, goal_adjustment_percent,
     limited_by, raised_to_minimum)
  values
    (target_user_id, result.calories_kcal, result.formula, result.bmr_kcal,
     result.maintenance_kcal, result.goal_adjustment_percent, result.limited_by,
     result.raised_to_minimum)
  on conflict (user_id) do update
  set calories_kcal = excluded.calories_kcal,
      formula = excluded.formula,
      bmr_kcal = excluded.bmr_kcal,
      maintenance_kcal = excluded.maintenance_kcal,
      goal_adjustment_percent = excluded.goal_adjustment_percent,
      limited_by = excluded.limited_by,
      raised_to_minimum = excluded.raised_to_minimum,
      calculated_at = now()
  where (saved.calories_kcal, saved.formula, saved.bmr_kcal, saved.maintenance_kcal,
         saved.goal_adjustment_percent, saved.limited_by, saved.raised_to_minimum)
    is distinct from
        (excluded.calories_kcal, excluded.formula, excluded.bmr_kcal, excluded.maintenance_kcal,
         excluded.goal_adjustment_percent, excluded.limited_by, excluded.raised_to_minimum);
end;
$$;

create function public.refresh_calorie_target_on_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.refresh_calorie_target(coalesce(new.user_id, old.user_id));
  return null;
end;
$$;

create trigger calorie_inputs_refresh_target
  after insert or update or delete on public.calorie_inputs
  for each row execute function public.refresh_calorie_target_on_change();

create trigger user_fitness_goals_refresh_target
  after insert or update or delete on public.user_fitness_goals
  for each row execute function public.refresh_calorie_target_on_change();

-- The caller's current target, or no row. It recalculates first, because a birthday changes
-- the result without any input changing.
create function public.get_calorie_target()
returns setof public.calorie_targets
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
begin
  if caller is null then
    raise exception 'sign in to read your calorie target'
      using errcode = 'insufficient_privilege';
  end if;

  perform public.refresh_calorie_target(caller);
  return query select * from public.calorie_targets where user_id = caller;
end;
$$;

-- ---------------------------------------------------------------------------
-- Privileges and row-level security
-- ---------------------------------------------------------------------------

revoke execute on function public.calculate_calorie_target(
  public.calorie_inputs, public.fitness_goal[], date) from public, anon, authenticated;
revoke execute on function public.refresh_calorie_target(uuid) from public, anon, authenticated;
revoke execute on function public.refresh_calorie_target_on_change() from public, anon, authenticated;
revoke execute on function public.get_calorie_target() from public, anon;
grant execute on function public.get_calorie_target() to authenticated;

revoke all on public.calorie_inputs, public.calorie_targets from anon, authenticated;
grant select, delete on public.calorie_inputs to authenticated;
grant insert (user_id, birth_date, sex, height_cm, weight_kg, activity_level,
              needs_medical_guidance, body_fat_percent, pace)
  on public.calorie_inputs to authenticated;
-- user_id is included because an upsert through the Data API sets every column it sends.
-- The policy below still refuses any row that is not the caller's own.
grant update (user_id, birth_date, sex, height_cm, weight_kg, activity_level,
              needs_medical_guidance, body_fat_percent, pace)
  on public.calorie_inputs to authenticated;
grant select on public.calorie_targets to authenticated;

alter table public.calorie_inputs enable row level security;
alter table public.calorie_targets enable row level security;

create policy "Users can read their own calorie inputs"
  on public.calorie_inputs for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can add their own calorie inputs"
  on public.calorie_inputs for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can change their own calorie inputs"
  on public.calorie_inputs for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can remove their own calorie inputs"
  on public.calorie_inputs for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can read their own calorie target"
  on public.calorie_targets for select to authenticated
  using ((select auth.uid()) = user_id);
