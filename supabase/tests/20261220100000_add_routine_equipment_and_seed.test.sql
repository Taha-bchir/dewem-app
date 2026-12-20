-- Checks for 20261220100000_add_routine_equipment_and_seed.sql.
--
-- Run it after applying the migration, for example in the Supabase SQL editor. Everything
-- happens inside one transaction that is rolled back, so no test data is left behind.
-- The script stops with an error at the first failed check; "all checks passed" means success.

begin;

do $$
declare
  failed boolean;
  seeded constant uuid[] := array[
    '5eed0000-0000-4000-8000-000000000001', '5eed0000-0000-4000-8000-000000000002',
    '5eed0000-0000-4000-8000-000000000003', '5eed0000-0000-4000-8000-000000000004',
    '5eed0000-0000-4000-8000-000000000005', '5eed0000-0000-4000-8000-000000000006',
    '5eed0000-0000-4000-8000-000000000007'
  ]::uuid[];
  r record;
  item jsonb;
begin
  -- The column exists, is text[], not null, and defaults to an empty array.
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'routines' and column_name = 'equipment'
      and data_type = 'ARRAY' and is_nullable = 'NO' and column_default like '%{}%'
  ) then
    raise exception 'FAIL: routines.equipment should be a not-null text[] defaulting to {}';
  end if;

  if not exists (select 1 from pg_indexes
                 where schemaname = 'public' and indexname = 'routines_equipment_idx'
                   and indexdef ilike '%gin%') then
    raise exception 'FAIL: the GIN index on routines.equipment is missing';
  end if;

  -- Authenticated users may write the column (column-level grants).
  if not has_column_privilege('authenticated', 'public.routines', 'equipment', 'INSERT')
     or not has_column_privilege('authenticated', 'public.routines', 'equipment', 'UPDATE') then
    raise exception 'FAIL: authenticated should be able to insert and update equipment';
  end if;

  -- Unknown equipment is refused; known equipment and the default are accepted.
  failed := false;
  begin
    insert into public.routines (title, description, level, goal, duration_minutes, exercises, equipment)
    values ('Bad', 'Bad', 'beginner', 'strength', 20,
            '[{"name": "Squat", "sets": 3, "reps": 5}]', array['treadmill']);
  exception when check_violation then failed := true;
  end;
  if not failed then
    raise exception 'FAIL: unknown equipment should be rejected';
  end if;

  -- `none` cannot be combined with other equipment.
  failed := false;
  begin
    insert into public.routines (title, description, level, goal, duration_minutes, exercises, equipment)
    values ('Contradiction', 'Contradiction', 'beginner', 'strength', 20,
            '[{"name": "Squat", "sets": 3, "reps": 5}]', array['none', 'mat']);
  exception when check_violation then failed := true;
  end;
  if not failed then
    raise exception 'FAIL: none combined with other equipment should be rejected';
  end if;

  insert into public.routines (title, description, level, goal, duration_minutes, exercises)
  values ('Defaults', 'Defaults', 'beginner', 'strength', 20,
          '[{"name": "Squat", "sets": 3, "reps": 5}]');
  if (select equipment from public.routines where title = 'Defaults') <> '{}' then
    raise exception 'FAIL: equipment should default to an empty array';
  end if;

  -- Seed: every starter routine is there, published, and well formed.
  if (select count(*) from public.routines where id = any (seeded)) <> cardinality(seeded) then
    raise exception 'FAIL: expected % seeded routines', cardinality(seeded);
  end if;

  for r in select * from public.routines where id = any (seeded) loop
    if r.status <> 'published' or r.published_at is null then
      raise exception 'FAIL: seeded routine "%" should be published', r.title;
    end if;
    if cardinality(r.equipment) = 0 then
      raise exception 'FAIL: seeded routine "%" has no equipment', r.title;
    end if;
    for item in select * from jsonb_array_elements(r.exercises) loop
      if coalesce(item ->> 'name', '') = '' or (item ->> 'sets') is null
         or ((item ->> 'reps') is null and (item ->> 'durationSeconds') is null) then
        raise exception 'FAIL: seeded routine "%" has an invalid exercise: %', r.title, item;
      end if;
    end loop;
  end loop;

  if (select count(distinct goal) from public.routines where id = any (seeded)) < 4
     or (select count(distinct level) from public.routines where id = any (seeded)) < 3 then
    raise exception 'FAIL: the seed should cover several goals and all levels';
  end if;

  -- Library filters work: no-equipment routines, and routines doable with dumbbells + bench.
  if not exists (select 1 from public.routines
                 where status = 'published' and equipment @> array['none']) then
    raise exception 'FAIL: expected a published no-equipment routine';
  end if;
  if not exists (select 1 from public.routines
                 where status = 'published' and equipment <@ array['dumbbells', 'bench']
                   and id = '5eed0000-0000-4000-8000-000000000002') then
    raise exception 'FAIL: the dumbbell routine should match a dumbbells + bench filter';
  end if;

  raise notice 'all checks passed';
end;
$$;

rollback;
