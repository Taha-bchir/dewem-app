-- Checks for 20261220110000_create_routine_favorites.sql.
--
-- Run it after applying the migration, for example in the Supabase SQL editor. Everything
-- happens inside one transaction that is rolled back, so no test data is left behind.
-- The script stops with an error at the first failed check; "all checks passed" means success.

begin;

insert into auth.users (id, email, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-00000000000a', 'member-a@test.dewem.invalid', '{"display_name": "Ann"}'),
  ('00000000-0000-4000-8000-00000000000b', 'member-b@test.dewem.invalid', '{"display_name": "Bea"}');

-- One published routine and one draft, created as the table owner.
insert into public.routines (id, title, description, level, goal, duration_minutes, exercises)
values
  ('00000000-0000-4000-8000-0000000000a1', 'Published', 'Published', 'beginner', 'strength', 20,
   '[{"name": "Squat", "sets": 3, "reps": 5}]'),
  ('00000000-0000-4000-8000-0000000000a2', 'Draft', 'Draft', 'beginner', 'strength', 20,
   '[{"name": "Squat", "sets": 3, "reps": 5}]');
update public.routines set status = 'published'
where id = '00000000-0000-4000-8000-0000000000a1';

-- ---------------------------------------------------------------------------
-- Structure and privileges (as the table owner)
-- ---------------------------------------------------------------------------

do $$
declare
  failed boolean;
begin
  if not exists (select 1 from pg_indexes
                 where schemaname = 'public' and indexname = 'routine_favorites_user_created_idx'
                   and indexdef ilike '%(user_id, created_at desc)%') then
    raise exception 'FAIL: the (user_id, created_at desc) index is missing';
  end if;

  if not (select relrowsecurity from pg_class where oid = 'public.routine_favorites'::regclass) then
    raise exception 'FAIL: row-level security is not enabled';
  end if;

  if has_table_privilege('anon', 'public.routine_favorites', 'select')
     or has_table_privilege('anon', 'public.routine_favorites', 'insert')
     or has_table_privilege('anon', 'public.routine_favorites', 'delete') then
    raise exception 'FAIL: anon should have no access to routine_favorites';
  end if;

  if not has_table_privilege('authenticated', 'public.routine_favorites', 'select')
     or not has_table_privilege('authenticated', 'public.routine_favorites', 'insert')
     or not has_table_privilege('authenticated', 'public.routine_favorites', 'delete') then
    raise exception 'FAIL: authenticated should be able to select, insert and delete';
  end if;

  if has_table_privilege('authenticated', 'public.routine_favorites', 'update')
     or has_any_column_privilege('authenticated', 'public.routine_favorites', 'update') then
    raise exception 'FAIL: authenticated should not be able to update favorites';
  end if;

  -- The same routine cannot be stored twice for one user.
  insert into public.routine_favorites (user_id, routine_id)
  values ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-0000000000a1');
  failed := false;
  begin
    insert into public.routine_favorites (user_id, routine_id)
    values ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-0000000000a1');
  exception when unique_violation then failed := true;
  end;
  if not failed then raise exception 'FAIL: duplicate favorite was accepted'; end if;

  -- Favorites must reference an existing user and routine.
  failed := false;
  begin
    insert into public.routine_favorites (user_id, routine_id)
    values ('00000000-0000-4000-8000-0000000000ff', '00000000-0000-4000-8000-0000000000a1');
  exception when foreign_key_violation then failed := true;
  end;
  if not failed then raise exception 'FAIL: favorite for a missing user was accepted'; end if;

  failed := false;
  begin
    insert into public.routine_favorites (user_id, routine_id)
    values ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-0000000000ff');
  exception when foreign_key_violation then failed := true;
  end;
  if not failed then raise exception 'FAIL: favorite for a missing routine was accepted'; end if;

  -- Member B has one favorite, which member A must never see or touch.
  insert into public.routine_favorites (user_id, routine_id)
  values ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-0000000000a1');
end;
$$;

-- ---------------------------------------------------------------------------
-- Access rules, as signed-in member A
-- ---------------------------------------------------------------------------

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-00000000000a", "role": "authenticated"}', true);

do $$
declare
  failed boolean;
  affected integer;
begin
  if (select count(*) from public.routine_favorites) <> 1
     or exists (select 1 from public.routine_favorites
                where user_id <> '00000000-0000-4000-8000-00000000000a') then
    raise exception 'FAIL: a member can see favorites of another account';
  end if;

  -- Cannot favorite for someone else.
  failed := false;
  begin
    insert into public.routine_favorites (user_id, routine_id)
    values ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-0000000000a1');
  exception when insufficient_privilege or unique_violation then failed := true;
  end;
  if not failed then raise exception 'FAIL: a member favorited on behalf of another user'; end if;

  -- Cannot favorite a draft routine (it is invisible to members).
  failed := false;
  begin
    insert into public.routine_favorites (user_id, routine_id)
    values ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-0000000000a2');
  exception when insufficient_privilege then failed := true;
  end;
  if not failed then raise exception 'FAIL: a member favorited a draft routine'; end if;

  -- No updates.
  failed := false;
  begin
    update public.routine_favorites set created_at = now() - interval '1 day';
  exception when insufficient_privilege then failed := true;
  end;
  if not failed then raise exception 'FAIL: a member updated a favorite'; end if;

  -- Deleting another user's favorite touches nothing.
  delete from public.routine_favorites where user_id = '00000000-0000-4000-8000-00000000000b';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'FAIL: a member removed another account''s favorite'; end if;

  -- Removing one's own works, and removing twice is harmless.
  delete from public.routine_favorites where routine_id = '00000000-0000-4000-8000-0000000000a1';
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'FAIL: a member could not remove their own favorite'; end if;
  delete from public.routine_favorites where routine_id = '00000000-0000-4000-8000-0000000000a1';

  -- Favoriting a published routine works.
  insert into public.routine_favorites (user_id, routine_id)
  values ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-0000000000a1');
end;
$$;

-- ---------------------------------------------------------------------------
-- Anonymous visitors
-- ---------------------------------------------------------------------------

reset role;
set local role anon;

do $$
declare
  failed boolean := false;
begin
  begin
    perform 1 from public.routine_favorites;
  exception when insufficient_privilege then failed := true;
  end;
  if not failed then raise exception 'FAIL: anon could read favorites'; end if;
end;
$$;

reset role;

-- Deleting a routine removes its favorites.
do $$
begin
  delete from public.routines where id = '00000000-0000-4000-8000-0000000000a1';
  if exists (select 1 from public.routine_favorites
             where routine_id = '00000000-0000-4000-8000-0000000000a1') then
    raise exception 'FAIL: favorites survived the deletion of their routine';
  end if;

  raise notice 'all checks passed';
end;
$$;

rollback;
