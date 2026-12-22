-- Checks for 20261220120000_create_workout_sessions.sql.
--
-- Run it after applying the migration, for example in the Supabase SQL editor. Everything
-- happens inside one transaction that is rolled back, so no test data is left behind.
-- The script stops with an error at the first failed check; "all checks passed" means success.

begin;

insert into auth.users (id, email, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-00000000000a', 'member-a@test.dewem.invalid', '{"display_name": "Ann"}'),
  ('00000000-0000-4000-8000-00000000000b', 'member-b@test.dewem.invalid', '{"display_name": "Bea"}');

-- One published routine with two exercises (3 sets, then 2 sets) and one draft.
insert into public.routines (id, title, description, level, goal, duration_minutes, exercises)
values
  ('00000000-0000-4000-8000-0000000000a1', 'Published', 'Published', 'beginner', 'strength', 20,
   '[{"name": "Squat", "sets": 3, "reps": 5}, {"name": "Plank", "sets": 2, "durationSeconds": 30}]'),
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
  fn text;
begin
  if not (select relrowsecurity from pg_class where oid = 'public.workout_sessions'::regclass)
     or not (select relrowsecurity from pg_class
             where oid = 'public.workout_session_exercises'::regclass) then
    raise exception 'FAIL: row-level security is not enabled';
  end if;

  if not exists (select 1 from pg_indexes
                 where schemaname = 'public'
                   and indexname = 'workout_sessions_one_in_progress_per_routine'
                   and indexdef ilike 'create unique index%') then
    raise exception 'FAIL: the one-in-progress-per-routine unique index is missing';
  end if;

  if has_table_privilege('anon', 'public.workout_sessions', 'select')
     or has_table_privilege('anon', 'public.workout_session_exercises', 'select') then
    raise exception 'FAIL: anon should have no access to workout sessions';
  end if;

  -- Users may read, but never write directly: the functions are the only write path.
  if not has_table_privilege('authenticated', 'public.workout_sessions', 'select')
     or not has_table_privilege('authenticated', 'public.workout_session_exercises', 'select') then
    raise exception 'FAIL: authenticated should be able to select';
  end if;
  if has_table_privilege('authenticated', 'public.workout_sessions', 'insert')
     or has_table_privilege('authenticated', 'public.workout_sessions', 'delete')
     or has_any_column_privilege('authenticated', 'public.workout_sessions', 'update')
     or has_table_privilege('authenticated', 'public.workout_session_exercises', 'insert')
     or has_table_privilege('authenticated', 'public.workout_session_exercises', 'delete')
     or has_any_column_privilege('authenticated', 'public.workout_session_exercises', 'update') then
    raise exception 'FAIL: authenticated should not be able to write sessions directly';
  end if;

  foreach fn in array array[
    'public.start_workout_session(uuid)',
    'public.record_workout_progress(uuid, integer, integer)',
    'public.complete_workout_session(uuid)',
    'public.abandon_workout_session(uuid)'
  ] loop
    if has_function_privilege('anon', fn, 'execute') then
      raise exception 'FAIL: anon can execute %', fn;
    end if;
    if not has_function_privilege('authenticated', fn, 'execute') then
      raise exception 'FAIL: authenticated cannot execute %', fn;
    end if;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Lifecycle, as signed-in member A
-- ---------------------------------------------------------------------------

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-00000000000a", "role": "authenticated"}', true);

do $$
declare
  failed boolean;
  s public.workout_sessions;
  p public.workout_session_exercises;
begin
  -- Start: in progress, with the user, a snapshot and ordered progress rows.
  s := public.start_workout_session('00000000-0000-4000-8000-0000000000a1');
  perform set_config('test.session_a', s.id::text, true);
  if s.status <> 'in_progress' or s.completed_at is not null or s.abandoned_at is not null
     or s.user_id <> '00000000-0000-4000-8000-00000000000a'
     or s.routine_title <> 'Published'
     or jsonb_array_length(s.exercises) <> 2 then
    raise exception 'FAIL: a new session is not in progress with its snapshot';
  end if;
  if (select array_agg(position order by position) from public.workout_session_exercises
      where session_id = s.id) <> array[1, 2]::smallint[]
     or (select array_agg(target_sets order by position) from public.workout_session_exercises
         where session_id = s.id) <> array[3, 2]::smallint[]
     or exists (select 1 from public.workout_session_exercises
                where session_id = s.id and (completed_sets <> 0 or completed_at is not null)) then
    raise exception 'FAIL: progress rows do not follow the routine''s exercises';
  end if;

  -- Only one in-progress session per routine.
  failed := false;
  begin
    perform public.start_workout_session('00000000-0000-4000-8000-0000000000a1');
  exception when unique_violation then failed := true;
  end;
  if not failed then raise exception 'FAIL: a second in-progress session was started'; end if;

  -- Draft and unknown routines cannot be started.
  failed := false;
  begin
    perform public.start_workout_session('00000000-0000-4000-8000-0000000000a2');
  exception when no_data_found then failed := true;
  end;
  if not failed then raise exception 'FAIL: a draft routine was started'; end if;

  failed := false;
  begin
    perform public.start_workout_session('00000000-0000-4000-8000-0000000000ff');
  exception when no_data_found then failed := true;
  end;
  if not failed then raise exception 'FAIL: an unknown routine was started'; end if;

  -- No direct writes, whatever the values.
  failed := false;
  begin
    insert into public.workout_sessions (user_id, routine_id, routine_title, exercises, status, completed_at)
    values ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-0000000000a1',
            'Forged', '[{"name": "x", "sets": 1}]', 'completed', now());
  exception when insufficient_privilege then failed := true;
  end;
  if not failed then raise exception 'FAIL: a member inserted a session directly'; end if;

  failed := false;
  begin
    update public.workout_sessions set status = 'completed', completed_at = now();
  exception when insufficient_privilege then failed := true;
  end;
  if not failed then raise exception 'FAIL: a member updated a session directly'; end if;

  -- Progress validation.
  failed := false;
  begin
    perform public.record_workout_progress(s.id, 1, 4);
  exception when invalid_parameter_value then failed := true;
  end;
  if not failed then raise exception 'FAIL: more sets than the target were accepted'; end if;

  failed := false;
  begin
    perform public.record_workout_progress(s.id, 1, -1);
  exception when invalid_parameter_value then failed := true;
  end;
  if not failed then raise exception 'FAIL: negative sets were accepted'; end if;

  failed := false;
  begin
    perform public.record_workout_progress(s.id, 3, 1);
  exception when no_data_found then failed := true;
  end;
  if not failed then raise exception 'FAIL: progress for a missing exercise was accepted'; end if;

  -- Partial progress does not complete an exercise; reaching the target does; lowering undoes it.
  p := public.record_workout_progress(s.id, 1, 2);
  if p.completed_sets <> 2 or p.completed_at is not null then
    raise exception 'FAIL: partial progress marked the exercise done';
  end if;
  p := public.record_workout_progress(s.id, 1, 3);
  if p.completed_sets <> 3 or p.completed_at is null then
    raise exception 'FAIL: reaching the target did not complete the exercise';
  end if;
  p := public.record_workout_progress(s.id, 1, 1);
  if p.completed_at is not null then
    raise exception 'FAIL: lowering progress did not reopen the exercise';
  end if;
  perform public.record_workout_progress(s.id, 1, 3);

  -- Completion needs every exercise done; the failed attempt changes nothing.
  failed := false;
  begin
    perform public.complete_workout_session(s.id);
  exception when object_not_in_prerequisite_state then failed := true;
  end;
  if not failed then raise exception 'FAIL: a session with unfinished exercises was completed'; end if;
  if (select status from public.workout_sessions where id = s.id) <> 'in_progress'
     or (select completed_at from public.workout_sessions where id = s.id) is not null then
    raise exception 'FAIL: a refused completion changed the session';
  end if;

  -- The routine changing later does not touch the session in progress.
  -- (Done by the owner in the next block; checked afterwards.)
end;
$$;

-- An admin edits the routine while A's session is in progress.
reset role;
update public.routines
set exercises = '[{"name": "Deadlift", "sets": 5, "reps": 3}]', title = 'Renamed'
where id = '00000000-0000-4000-8000-0000000000a1';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-00000000000a", "role": "authenticated"}', true);

do $$
declare
  failed boolean;
  sid uuid := current_setting('test.session_a')::uuid;
  s public.workout_sessions;
begin
  select * into s from public.workout_sessions where id = sid;
  if s.routine_title <> 'Published'
     or s.exercises -> 0 ->> 'name' <> 'Squat'
     or jsonb_array_length(s.exercises) <> 2 then
    raise exception 'FAIL: editing the routine changed a session''s snapshot';
  end if;

  perform public.record_workout_progress(sid, 2, 2);

  s := public.complete_workout_session(sid);
  if s.status <> 'completed' or s.completed_at is null or s.abandoned_at is not null then
    raise exception 'FAIL: the finished session was not completed';
  end if;

  -- Completed sessions are immutable.
  failed := false;
  begin
    perform public.record_workout_progress(sid, 1, 0);
  exception when object_not_in_prerequisite_state then failed := true;
  end;
  if not failed then raise exception 'FAIL: progress changed a completed session'; end if;

  failed := false;
  begin
    perform public.complete_workout_session(sid);
  exception when object_not_in_prerequisite_state then failed := true;
  end;
  if not failed then raise exception 'FAIL: a session was completed twice'; end if;

  failed := false;
  begin
    perform public.abandon_workout_session(sid);
  exception when object_not_in_prerequisite_state then failed := true;
  end;
  if not failed then raise exception 'FAIL: a completed session was abandoned'; end if;

  -- Finishing frees the slot: the (now renamed) routine can be started again.
  s := public.start_workout_session('00000000-0000-4000-8000-0000000000a1');
  perform set_config('test.session_a2', s.id::text, true);
  if s.routine_title <> 'Renamed' or s.exercises -> 0 ->> 'name' <> 'Deadlift' then
    raise exception 'FAIL: a new session did not snapshot the current routine';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Another member
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-00000000000b", "role": "authenticated"}', true);

do $$
declare
  failed boolean;
  sid uuid := current_setting('test.session_a2')::uuid;
begin
  if exists (select 1 from public.workout_sessions)
     or exists (select 1 from public.workout_session_exercises) then
    raise exception 'FAIL: a member can see another account''s sessions';
  end if;

  failed := false;
  begin
    perform public.record_workout_progress(sid, 1, 1);
  exception when no_data_found then failed := true;
  end;
  if not failed then raise exception 'FAIL: a member recorded progress on another''s session'; end if;

  failed := false;
  begin
    perform public.complete_workout_session(sid);
  exception when no_data_found then failed := true;
  end;
  if not failed then raise exception 'FAIL: a member completed another''s session'; end if;

  failed := false;
  begin
    perform public.abandon_workout_session(sid);
  exception when no_data_found then failed := true;
  end;
  if not failed then raise exception 'FAIL: a member abandoned another''s session'; end if;

  -- B has their own, independent session for the same routine.
  perform public.start_workout_session('00000000-0000-4000-8000-0000000000a1');
end;
$$;

-- ---------------------------------------------------------------------------
-- Abandoning, as member A
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-00000000000a", "role": "authenticated"}', true);

do $$
declare
  failed boolean;
  sid uuid := current_setting('test.session_a2')::uuid;
  s public.workout_sessions;
begin
  perform public.record_workout_progress(sid, 1, 5);

  s := public.abandon_workout_session(sid);
  if s.status <> 'abandoned' or s.abandoned_at is null or s.completed_at is not null then
    raise exception 'FAIL: the session was not abandoned';
  end if;

  failed := false;
  begin
    perform public.complete_workout_session(sid);
  exception when object_not_in_prerequisite_state then failed := true;
  end;
  if not failed then raise exception 'FAIL: an abandoned session was completed'; end if;

  failed := false;
  begin
    perform public.record_workout_progress(sid, 1, 0);
  exception when object_not_in_prerequisite_state then failed := true;
  end;
  if not failed then raise exception 'FAIL: progress changed an abandoned session'; end if;

  -- History: one completed, one abandoned.
  if (select count(*) from public.workout_sessions where status = 'completed') <> 1
     or (select count(*) from public.workout_sessions where status = 'abandoned') <> 1 then
    raise exception 'FAIL: history does not separate completed and abandoned sessions';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Database-level guards, as the table owner (what even a buggy function cannot do)
-- ---------------------------------------------------------------------------

reset role;

do $$
declare
  failed boolean;
  done_id uuid := current_setting('test.session_a')::uuid;
  open_id uuid;
begin
  -- Ended sessions and their progress cannot be changed.
  failed := false;
  begin
    update public.workout_sessions set status = 'in_progress', completed_at = null
    where id = done_id;
  exception when object_not_in_prerequisite_state then failed := true;
  end;
  if not failed then raise exception 'FAIL: a completed session was reopened'; end if;

  failed := false;
  begin
    update public.workout_session_exercises set completed_sets = 0, completed_at = null
    where session_id = done_id and position = 1;
  exception when object_not_in_prerequisite_state then failed := true;
  end;
  if not failed then raise exception 'FAIL: progress of a completed session changed'; end if;

  -- A session cannot be born completed.
  failed := false;
  begin
    insert into public.workout_sessions (user_id, routine_id, routine_title, exercises, status, completed_at)
    values ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-0000000000a1',
            'x', '[{"name": "x", "sets": 1}]', 'completed', now());
  exception when object_not_in_prerequisite_state then failed := true;
  end;
  if not failed then raise exception 'FAIL: a session was inserted as completed'; end if;

  -- Even a direct update cannot complete a session whose exercises are unfinished.
  select id into open_id from public.workout_sessions
  where user_id = '00000000-0000-4000-8000-00000000000b' and status = 'in_progress';
  failed := false;
  begin
    update public.workout_sessions set status = 'completed', completed_at = now()
    where id = open_id;
  exception when object_not_in_prerequisite_state then failed := true;
  end;
  if not failed then raise exception 'FAIL: an unfinished session was completed directly'; end if;
  if (select status from public.workout_sessions where id = open_id) <> 'in_progress' then
    raise exception 'FAIL: a refused completion left the session changed';
  end if;

  -- completed_at and the status always agree.
  failed := false;
  begin
    update public.workout_sessions set completed_at = now() where id = open_id;
  exception when check_violation then failed := true;
  end;
  if not failed then raise exception 'FAIL: completed_at was set on an in-progress session'; end if;

  -- The snapshot, owner and routine of a session cannot be rewritten.
  failed := false;
  begin
    update public.workout_sessions set exercises = '[{"name": "x", "sets": 1}]' where id = open_id;
  exception when insufficient_privilege then failed := true;
  end;
  if not failed then raise exception 'FAIL: a session''s snapshot was rewritten'; end if;

  -- Progress stays within the target.
  failed := false;
  begin
    update public.workout_session_exercises set completed_sets = 99
    where session_id = open_id and position = 1;
  exception when check_violation then failed := true;
  end;
  if not failed then raise exception 'FAIL: progress beyond the target was stored'; end if;

  -- Exercise rows are unique per session position.
  failed := false;
  begin
    insert into public.workout_session_exercises (session_id, position, target_sets)
    values (open_id, 1, 3);
  exception when unique_violation then failed := true;
  end;
  if not failed then raise exception 'FAIL: a duplicate exercise position was accepted'; end if;

  -- A routine with workout history cannot be hard-deleted.
  failed := false;
  begin
    delete from public.routines where id = '00000000-0000-4000-8000-0000000000a1';
  exception when foreign_key_violation or restrict_violation then failed := true;
  end;
  if not failed then raise exception 'FAIL: a routine with sessions was deleted'; end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Anonymous visitors
-- ---------------------------------------------------------------------------

set local role anon;

do $$
declare
  failed boolean := false;
begin
  begin
    perform 1 from public.workout_sessions;
  exception when insufficient_privilege then failed := true;
  end;
  if not failed then raise exception 'FAIL: anon could read workout sessions'; end if;

  failed := false;
  begin
    perform public.start_workout_session('00000000-0000-4000-8000-0000000000a1');
  exception when insufficient_privilege then failed := true;
  end;
  if not failed then raise exception 'FAIL: anon could start a workout session'; end if;
end;
$$;

reset role;

-- Deleting an account removes its sessions and their progress.
do $$
begin
  delete from auth.users where id = '00000000-0000-4000-8000-00000000000a';
  if exists (select 1 from public.workout_sessions
             where user_id = '00000000-0000-4000-8000-00000000000a')
     or exists (select 1 from public.workout_session_exercises
                where session_id = current_setting('test.session_a')::uuid) then
    raise exception 'FAIL: sessions survived the deletion of their account';
  end if;

  raise notice 'all checks passed';
end;
$$;

rollback;
