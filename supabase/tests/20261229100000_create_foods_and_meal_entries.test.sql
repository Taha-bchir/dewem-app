-- Checks for 20261229100000_create_foods_and_meal_entries.sql.
--
-- Run it after applying the migration, for example in the Supabase SQL editor. Everything
-- happens inside one transaction that is rolled back, so no test data is left behind.
-- The script stops with an error at the first failed check; "all checks passed" means success.

begin;

insert into auth.users (id, email, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-00000000000a', 'member-a@test.dewem.invalid', '{"display_name": "Ann"}'),
  ('00000000-0000-4000-8000-00000000000b', 'member-b@test.dewem.invalid', '{"display_name": "Bea"}');

insert into public.foods (id, name, serving_size, serving_unit, calories_kcal, protein_g)
values
  ('00000000-0000-4000-8000-0000000000f1', 'Test food in grams', 100, 'g', 200, null),
  ('00000000-0000-4000-8000-0000000000f2', 'Test food in pieces', 1, 'piece', 80, 6);

insert into public.meal_entries (id, user_id, food_id, quantity, quantity_unit, meal_type, eaten_on)
values
  ('00000000-0000-4000-8000-0000000000e1', '00000000-0000-4000-8000-00000000000a',
   '00000000-0000-4000-8000-0000000000f1', 150, 'g', 'lunch', '2026-12-28'),
  ('00000000-0000-4000-8000-0000000000e2', '00000000-0000-4000-8000-00000000000b',
   '00000000-0000-4000-8000-0000000000f1', 50, 'g', 'dinner', '2026-12-28');

-- ---------------------------------------------------------------------------
-- Structure and constraints (as the table owner)
-- ---------------------------------------------------------------------------

do $$
declare
  statement text;
  failed boolean;
begin
  if exists (select 1 from pg_class
             where oid in ('public.foods'::regclass, 'public.meal_entries'::regclass)
               and not relrowsecurity) then
    raise exception 'FAIL: row-level security is not enabled';
  end if;

  if has_any_column_privilege('anon', 'public.foods', 'select, insert, update')
     or has_any_column_privilege('anon', 'public.meal_entries', 'select, insert, update')
     or has_table_privilege('anon', 'public.meal_entries', 'delete') then
    raise exception 'FAIL: anon should have no access to foods or meal entries';
  end if;

  -- Each of these must be refused by a constraint.
  foreach statement in array array[
    -- Serving basis and nutrients
    $q$insert into public.foods (name, serving_size, serving_unit, calories_kcal) values ('X1', 0, 'g', 1)$q$,
    $q$insert into public.foods (name, serving_size, serving_unit, calories_kcal) values ('X2', 100, 'g', -1)$q$,
    $q$insert into public.foods (name, serving_size, serving_unit, calories_kcal) values ('X3', 100, 'g', null)$q$,
    $q$insert into public.foods (name, serving_size, serving_unit, calories_kcal) values ('X4', 100, 'g', 'NaN')$q$,
    $q$insert into public.foods (name, serving_size, serving_unit, calories_kcal, fat_g) values ('X5', 100, 'g', 1, -1)$q$,
    $q$insert into public.foods (name, serving_size, serving_unit, calories_kcal, protein_g, carbs_g) values ('X6', 100, 'g', 1, 60, 60)$q$,
    $q$insert into public.foods (name, serving_size, serving_unit, calories_kcal) values (' X7', 100, 'g', 1)$q$,
    $q$insert into public.foods (name, serving_size, serving_unit, calories_kcal) values ('TEST FOOD IN GRAMS', 100, 'g', 1)$q$,
    -- Quantities and units
    $q$update public.meal_entries set quantity = 0$q$,
    $q$update public.meal_entries set quantity = 10001$q$,
    $q$update public.meal_entries set quantity_unit = 'ml'$q$,
    $q$update public.meal_entries set food_id = '00000000-0000-4000-8000-0000000000f2'$q$,
    $q$update public.meal_entries set food_id = '00000000-0000-4000-8000-0000000000ff'$q$,
    $q$update public.meal_entries set eaten_on = '1999-12-31'$q$,
    -- A food in use can neither disappear nor change its unit
    $q$delete from public.foods where id = '00000000-0000-4000-8000-0000000000f1'$q$,
    $q$update public.foods set serving_unit = 'ml' where id = '00000000-0000-4000-8000-0000000000f1'$q$
  ] loop
    failed := false;
    begin
      execute statement;
    exception when integrity_constraint_violation or check_violation or not_null_violation
      or unique_violation or foreign_key_violation or restrict_violation then failed := true;
    end;
    if not failed then raise exception 'FAIL: accepted: %', statement; end if;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Access rules, as signed-in member A
-- ---------------------------------------------------------------------------

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-00000000000a", "role": "authenticated"}', true);

do $$
declare
  statement text;
  failed boolean;
  affected integer;
begin
  if not exists (select 1 from public.foods
                 where id = '00000000-0000-4000-8000-0000000000f1' and protein_g is null) then
    raise exception 'FAIL: a member cannot read the food catalogue';
  end if;

  if (select count(*) from public.meal_entries) <> 1 then
    raise exception 'FAIL: a member should see exactly their own meal entries';
  end if;

  foreach statement in array array[
    -- The catalogue is read-only for members
    $q$insert into public.foods (name, serving_size, serving_unit, calories_kcal) values ('Y', 1, 'g', 1)$q$,
    $q$update public.foods set calories_kcal = 1$q$,
    $q$delete from public.foods$q$,
    -- No entries for, or handed to, another user
    $q$insert into public.meal_entries (user_id, food_id, quantity, quantity_unit, meal_type, eaten_on)
       values ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-0000000000f1', 1, 'g', 'lunch', '2026-12-28')$q$,
    $q$update public.meal_entries set user_id = '00000000-0000-4000-8000-00000000000b'$q$,
    $q$update public.meal_entries set created_at = now()$q$
  ] loop
    failed := false;
    begin
      execute statement;
    exception when insufficient_privilege then failed := true;
    end;
    if not failed then raise exception 'FAIL: a member was allowed to: %', statement; end if;
  end loop;

  -- Another user's entry cannot be changed or removed.
  update public.meal_entries set quantity = 1 where id = '00000000-0000-4000-8000-0000000000e2';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'FAIL: a member changed another account''s entry'; end if;
  delete from public.meal_entries where id = '00000000-0000-4000-8000-0000000000e2';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'FAIL: a member removed another account''s entry'; end if;

  -- One's own entries can be added, changed (food and unit together) and removed.
  insert into public.meal_entries (user_id, food_id, quantity, quantity_unit, meal_type, eaten_on)
  values ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-0000000000f2',
          2, 'piece', 'breakfast', '2026-12-28');
  update public.meal_entries
  set food_id = '00000000-0000-4000-8000-0000000000f2', quantity = 1.5, quantity_unit = 'piece'
  where id = '00000000-0000-4000-8000-0000000000e1';
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'FAIL: a member could not change their own entry'; end if;
  delete from public.meal_entries;
  get diagnostics affected = row_count;
  if affected <> 2 then raise exception 'FAIL: a member could not remove their own entries'; end if;
end;
$$;

reset role;

do $$
begin
  if not exists (select 1 from public.meal_entries
                 where id = '00000000-0000-4000-8000-0000000000e2' and quantity = 50) then
    raise exception 'FAIL: another account''s entry was affected';
  end if;

  raise notice 'all checks passed';
end;
$$;

rollback;
