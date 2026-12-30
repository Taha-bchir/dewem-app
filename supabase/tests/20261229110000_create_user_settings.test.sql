-- Checks for 20261229110000_create_user_settings.sql.
--
-- Run it after applying the migration, for example in the Supabase SQL editor. Everything
-- happens inside one transaction that is rolled back, so no test data is left behind.
-- The script stops with an error at the first failed check; "all checks passed" means success.

begin;

insert into auth.users (id, email, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-00000000000a', 'member-a@test.dewem.invalid', '{"display_name": "Ann"}'),
  ('00000000-0000-4000-8000-00000000000b', 'member-b@test.dewem.invalid', '{"display_name": "Bea"}');

insert into public.user_settings (user_id, time_zone)
values ('00000000-0000-4000-8000-00000000000b', 'Asia/Tokyo');

do $$
begin
  if exists (select 1 from pg_class
             where oid = 'public.user_settings'::regclass and not relrowsecurity) then
    raise exception 'FAIL: row-level security is not enabled';
  end if;
  if has_any_column_privilege('anon', 'public.user_settings', 'select, insert, update') then
    raise exception 'FAIL: anon should have no access to settings';
  end if;
  if to_regclass('public.workout_sessions_user_completed_idx') is null then
    raise exception 'FAIL: the workout history index is missing';
  end if;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-00000000000a", "role": "authenticated"}', true);

do $$
declare
  statement text;
  failed boolean;
begin
  if exists (select 1 from public.user_settings) then
    raise exception 'FAIL: a member can see another account''s settings';
  end if;

  -- The upsert the API sends, twice: it adds the row, then changes it.
  insert into public.user_settings (user_id, time_zone)
  values ('00000000-0000-4000-8000-00000000000a', 'UTC')
  on conflict (user_id) do update
  set user_id = excluded.user_id, time_zone = excluded.time_zone;
  insert into public.user_settings (user_id, time_zone)
  values ('00000000-0000-4000-8000-00000000000a', 'America/Argentina/Buenos_Aires')
  on conflict (user_id) do update
  set user_id = excluded.user_id, time_zone = excluded.time_zone;
  if (select time_zone from public.user_settings) <> 'America/Argentina/Buenos_Aires' then
    raise exception 'FAIL: a member could not change their own time zone';
  end if;

  foreach statement in array array[
    $q$insert into public.user_settings (user_id, time_zone)
       values ('00000000-0000-4000-8000-00000000000b', 'UTC')
       on conflict (user_id) do update set time_zone = excluded.time_zone$q$,
    $q$update public.user_settings set user_id = '00000000-0000-4000-8000-00000000000b'$q$,
    $q$update public.user_settings set time_zone = ''$q$,
    $q$update public.user_settings set time_zone = '+02:00'$q$,
    $q$delete from public.user_settings$q$
  ] loop
    failed := false;
    begin
      execute statement;
    exception when insufficient_privilege or check_violation or unique_violation then failed := true;
    end;
    if not failed then raise exception 'FAIL: a member was allowed to: %', statement; end if;
  end loop;
end;
$$;

reset role;

do $$
begin
  if (select time_zone from public.user_settings
      where user_id = '00000000-0000-4000-8000-00000000000b') <> 'Asia/Tokyo' then
    raise exception 'FAIL: another account''s settings were changed';
  end if;

  raise notice 'all checks passed';
end;
$$;

rollback;
