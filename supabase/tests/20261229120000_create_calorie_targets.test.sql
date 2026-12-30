-- Checks for 20261229120000_create_calorie_targets.sql.
--
-- Run it after applying the migration, for example in the Supabase SQL editor. Everything
-- happens inside one transaction that is rolled back, so no test data is left behind.
-- The script stops with an error at the first failed check; "all checks passed" means success.

begin;

insert into auth.users (id, email, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-00000000000a', 'member-a@test.dewem.invalid', '{"display_name": "Ann"}'),
  ('00000000-0000-4000-8000-00000000000b', 'member-b@test.dewem.invalid', '{"display_name": "Bea"}');

-- ---------------------------------------------------------------------------
-- The calculation rules
-- ---------------------------------------------------------------------------

do $$
declare
  -- A woman of 30 with a BMI of 22: 1320.25 kcal at rest, 2046.4 in a normal day.
  person constant jsonb := '{"birth_date": "1996-06-15", "sex": "female", "height_cm": 165,
    "weight_kg": 60, "activity_level": "moderate", "needs_medical_guidance": false}';
  example record;
  actual text;
begin
  for example in
    select * from (values
      -- Goals
      ('keeps the weight', '{}', '{strength}', '2050 mifflin_st_jeor 1320 2046 0 - f'),
      ('muscle building', '{}', '{muscle_building}', '2250 mifflin_st_jeor 1320 2046 10 - f'),
      ('both cancel out', '{}', '{weight_loss,muscle_building}', '2050 mifflin_st_jeor 1320 2046 0 - f'),
      -- Pace, for a BMI of 29.4: 1520.25 at rest, 2356.4 in a normal day
      ('loss, no pace', '{"weight_kg": 80}', '{weight_loss,mobility}', '2000 mifflin_st_jeor 1520 2356 -15 - f'),
      ('loss, gentle', '{"weight_kg": 80, "pace": "gentle"}', '{weight_loss}', '2120 mifflin_st_jeor 1520 2356 -10 - f'),
      ('loss, fast', '{"weight_kg": 80, "pace": "fast"}', '{weight_loss}', '1890 mifflin_st_jeor 1520 2356 -20 - f'),
      ('muscle, gentle', '{"pace": "gentle"}', '{muscle_building}', '2150 mifflin_st_jeor 1320 2046 5 - f'),
      ('muscle, fast', '{"pace": "fast"}', '{muscle_building}', '2350 mifflin_st_jeor 1320 2046 15 - f'),
      -- Limits
      ('healthy weight', '{"pace": "fast"}', '{weight_loss}', '1840 mifflin_st_jeor 1320 2046 -10 healthy_weight f'),
      ('healthy weight, gentle', '{"pace": "gentle"}', '{weight_loss}', '1840 mifflin_st_jeor 1320 2046 -10 - f'),
      ('underweight', '{"weight_kg": 48}', '{weight_loss}', '1860 mifflin_st_jeor 1200 1860 0 underweight f'),
      ('64 years', '{"weight_kg": 80, "birth_date": "1961-12-30"}', '{weight_loss}', '1780 mifflin_st_jeor 1350 2093 -15 - f'),
      ('65 years', '{"weight_kg": 80, "birth_date": "1961-12-29"}', '{weight_loss}', '2090 mifflin_st_jeor 1345 2085 0 older_adult f'),
      ('high weight', '{"weight_kg": 90}', '{muscle_building}', '2510 mifflin_st_jeor 1620 2511 0 high_weight f'),
      ('high weight, muscular', '{"weight_kg": 90, "body_fat_percent": 20}', '{muscle_building}', '3280 katch_mcardle 1925 2984 10 - f'),
      ('minimum', '{"weight_kg": 70, "height_cm": 150, "birth_date": "1963-01-01", "activity_level": "sedentary", "pace": "fast"}', '{weight_loss}', '1200 mifflin_st_jeor 1162 1394 -20 - t'),
      -- Body composition: the same weight with more muscle needs more energy
      ('body fat 30%', '{"body_fat_percent": 30}', '{strength}', '1980 katch_mcardle 1277 1980 0 - f'),
      ('body fat 18%', '{"body_fat_percent": 18}', '{strength}', '2220 katch_mcardle 1433 2221 0 - f'),
      -- Sex and activity
      ('man', '{"sex": "male", "height_cm": 180, "weight_kg": 80, "activity_level": "sedentary"}', '{endurance}', '2140 mifflin_st_jeor 1780 2136 0 - f'),
      ('very active man', '{"sex": "male", "height_cm": 180, "weight_kg": 80, "activity_level": "very_active"}', '{endurance}', '3380 mifflin_st_jeor 1780 3382 0 - f'),
      -- 18 on the day itself, still 17 the day before
      ('turns 18 today', '{"birth_date": "2008-12-29"}', '{strength}', '2140 mifflin_st_jeor 1380 2139 0 - f'),
      ('17 until tomorrow', '{"birth_date": "2008-12-30"}', '{strength}', null),
      ('needs medical guidance', '{"needs_medical_guidance": true}', '{strength}', null),
      -- Every required input
      ('no goal', '{}', '{}', null),
      ('no birth date', '{"birth_date": null}', '{strength}', null),
      ('no sex', '{"sex": null}', '{strength}', null),
      ('no height', '{"height_cm": null}', '{strength}', null),
      ('no weight', '{"weight_kg": null}', '{strength}', null),
      ('no activity', '{"activity_level": null}', '{strength}', null),
      ('no health answer', '{"needs_medical_guidance": null}', '{strength}', null)
    ) as t (name, changes, goals, expected)
  loop
    select concat_ws(' ', calories_kcal, formula, bmr_kcal, maintenance_kcal,
                     goal_adjustment_percent, coalesce(limited_by::text, '-'), raised_to_minimum)
    into actual
    from public.calculate_calorie_target(
      jsonb_populate_record(null::public.calorie_inputs, person || example.changes::jsonb),
      example.goals::public.fitness_goal[], date '2026-12-29');
    if actual is distinct from example.expected then
      raise exception 'FAIL: % gave %, expected %', example.name, actual, example.expected;
    end if;
  end loop;
end;
$$;

do $$
declare
  statement text;
  failed boolean;
begin
  if exists (select 1 from pg_class
             where oid in ('public.calorie_inputs'::regclass, 'public.calorie_targets'::regclass)
               and not relrowsecurity) then
    raise exception 'FAIL: row-level security is not enabled';
  end if;
  if has_any_column_privilege('anon', 'public.calorie_inputs', 'select, insert, update')
     or has_any_column_privilege('anon', 'public.calorie_targets', 'select, insert, update')
     or has_function_privilege('anon', 'public.get_calorie_target()', 'execute')
     or has_function_privilege('authenticated', 'public.refresh_calorie_target(uuid)', 'execute') then
    raise exception 'FAIL: calorie data or functions are open to a role that must not use them';
  end if;

  foreach statement in array array[
    $q$insert into public.calorie_inputs (user_id, height_cm) values ('00000000-0000-4000-8000-00000000000a', 99)$q$,
    $q$insert into public.calorie_inputs (user_id, height_cm) values ('00000000-0000-4000-8000-00000000000a', 'NaN')$q$,
    $q$insert into public.calorie_inputs (user_id, weight_kg) values ('00000000-0000-4000-8000-00000000000a', 301)$q$,
    $q$insert into public.calorie_inputs (user_id, body_fat_percent) values ('00000000-0000-4000-8000-00000000000a', 4.9)$q$,
    $q$insert into public.calorie_inputs (user_id, birth_date) values ('00000000-0000-4000-8000-00000000000a', '1899-12-31')$q$
  ] loop
    failed := false;
    begin
      execute statement;
    exception when check_violation then failed := true;
    end;
    if not failed then raise exception 'FAIL: accepted: %', statement; end if;
  end loop;
end;
$$;

-- Bea has a target that Ann must never see.
insert into public.user_fitness_goals (user_id, goal)
values ('00000000-0000-4000-8000-00000000000b', 'strength');
insert into public.calorie_inputs
  (user_id, birth_date, sex, height_cm, weight_kg, activity_level, needs_medical_guidance)
values ('00000000-0000-4000-8000-00000000000b', '1990-01-01', 'female', 170, 65, 'light', false);

-- ---------------------------------------------------------------------------
-- Access and automatic updates, as signed-in member A
-- ---------------------------------------------------------------------------

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-00000000000a", "role": "authenticated"}', true);

do $$
declare
  statement text;
  failed boolean;
  first_target integer;
begin
  if exists (select 1 from public.calorie_inputs)
     or exists (select 1 from public.calorie_targets)
     or exists (select 1 from public.get_calorie_target()) then
    raise exception 'FAIL: a member can see another account''s calorie data';
  end if;

  perform public.set_fitness_goals('{weight_loss}');
  insert into public.calorie_inputs
    (user_id, birth_date, sex, height_cm, weight_kg, needs_medical_guidance)
  values ('00000000-0000-4000-8000-00000000000a', '1996-06-15', 'female', 165, 60, false);
  if exists (select 1 from public.get_calorie_target()) then
    raise exception 'FAIL: a target exists although the activity level is missing';
  end if;

  -- The upsert the API sends for one field: the others stay as they are.
  insert into public.calorie_inputs (user_id, activity_level)
  values ('00000000-0000-4000-8000-00000000000a', 'moderate')
  on conflict (user_id) do update
  set user_id = excluded.user_id, activity_level = excluded.activity_level;
  select calories_kcal into first_target from public.calorie_targets;
  if first_target is null then
    raise exception 'FAIL: no target was saved once every input was known';
  end if;

  update public.calorie_inputs set weight_kg = 70;
  if (select calories_kcal from public.calorie_targets) <= first_target then
    raise exception 'FAIL: the target did not follow a weight change';
  end if;
  perform public.set_fitness_goals('{muscle_building}');
  if (select goal_adjustment_percent from public.calorie_targets) <> 10 then
    raise exception 'FAIL: the target did not follow a goal change';
  end if;
  update public.calorie_inputs set pace = 'gentle', body_fat_percent = 25;
  if (select (goal_adjustment_percent, formula) from public.calorie_targets)
     is distinct from (5::smallint, 'katch_mcardle'::public.calorie_formula) then
    raise exception 'FAIL: the target did not follow the pace and body fat';
  end if;
  update public.calorie_inputs set needs_medical_guidance = true;
  if exists (select 1 from public.calorie_targets) then
    raise exception 'FAIL: the target was kept for someone who needs medical guidance';
  end if;
  update public.calorie_inputs set needs_medical_guidance = false;

  foreach statement in array array[
    $q$update public.calorie_targets set calories_kcal = 5000$q$,
    $q$insert into public.calorie_targets values ('00000000-0000-4000-8000-00000000000a', 1, 'katch_mcardle', 1, 1, 0, null, false)$q$,
    $q$delete from public.calorie_targets$q$,
    $q$select public.refresh_calorie_target('00000000-0000-4000-8000-00000000000b')$q$,
    $q$insert into public.calorie_inputs (user_id, weight_kg) values ('00000000-0000-4000-8000-00000000000b', 70)
       on conflict (user_id) do update set weight_kg = excluded.weight_kg$q$,
    $q$update public.calorie_inputs set user_id = '00000000-0000-4000-8000-00000000000b'$q$
  ] loop
    failed := false;
    begin
      execute statement;
    exception when insufficient_privilege then failed := true;
    end;
    if not failed then raise exception 'FAIL: a member was allowed to: %', statement; end if;
  end loop;

  update public.calorie_inputs set height_cm = null;
  if exists (select 1 from public.calorie_targets) then
    raise exception 'FAIL: the target was kept after an input was cleared';
  end if;
end;
$$;

reset role;

-- ---------------------------------------------------------------------------
-- Birthdays and deleted accounts
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from public.calorie_targets
                 where user_id = '00000000-0000-4000-8000-00000000000b') then
    raise exception 'FAIL: another account''s target was affected';
  end if;

  -- The highest target the accepted inputs allow can still be saved.
  insert into public.user_fitness_goals (user_id, goal)
  values ('00000000-0000-4000-8000-00000000000a', 'muscle_building') on conflict do nothing;
  update public.calorie_inputs
  set sex = 'male', height_cm = 250, weight_kg = 300, body_fat_percent = 5,
      activity_level = 'very_active', pace = 'fast'
  where user_id = '00000000-0000-4000-8000-00000000000a';
  if (select calories_kcal from public.calorie_targets
      where user_id = '00000000-0000-4000-8000-00000000000a') is distinct from 14260 then
    raise exception 'FAIL: the highest possible target was not saved';
  end if;

  -- A target from before the last birthday is corrected when it is read.
  update public.calorie_targets set bmr_kcal = 1
  where user_id = '00000000-0000-4000-8000-00000000000b';
  perform set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-00000000000b"}', true);
  if (select bmr_kcal from public.get_calorie_target()) = 1 then
    raise exception 'FAIL: an outdated target was returned';
  end if;

  delete from auth.users where id = '00000000-0000-4000-8000-00000000000b';
  if exists (select 1 from public.calorie_targets
             where user_id = '00000000-0000-4000-8000-00000000000b') then
    raise exception 'FAIL: the target outlived its account';
  end if;

  raise notice 'all checks passed';
end;
$$;

rollback;
