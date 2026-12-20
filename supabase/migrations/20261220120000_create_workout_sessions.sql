-- Workout sessions for Sprint 2.
--
-- * public.workout_sessions: one run of a routine by one user. It keeps a snapshot of the
--   routine's exercises taken at start, so editing the routine later never changes a
--   session in progress or in the user's history.
-- * public.workout_session_exercises: ordered per-exercise progress (one row per snapshot
--   exercise, created when the session starts).
-- * start_workout_session(), record_workout_progress(), complete_workout_session() and
--   abandon_workout_session(): the ONLY way to write sessions. Signed-in users have read
--   access to their own rows and no direct insert, update or delete.
--
-- Rules the database enforces:
--   * A session starts 'in_progress' and ends exactly once, as 'completed' or 'abandoned'.
--     Ended sessions and their progress are immutable (triggers, even for the functions).
--   * Completion rule: a session can be completed only while in progress AND only when every
--     exercise has all its target sets done. An incomplete session cannot be marked
--     completed by any path: the check runs in the same statement that sets the status.
--   * completed_at is set if and only if the status is 'completed' (check constraint), so a
--     failed or partial save leaves the session in progress, never half-completed. Each
--     function is one transaction: if anything fails, nothing is stored.
--   * At most one in-progress session per user and routine (partial unique index).
--   * Sessions can only be started for published routines.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

create type public.workout_session_status as enum ('in_progress', 'completed', 'abandoned');
comment on type public.workout_session_status is
  'Lifecycle of a workout session. Only completed sessions count as finished workouts.';

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- ON DELETE RESTRICT: workout history must never silently lose its routine or be
  -- rewritten. Routines are unpublished, not deleted; a routine that members have trained
  -- cannot be hard-deleted. (SET NULL would also have to update immutable ended sessions.)
  routine_id uuid not null references public.routines (id) on delete restrict,
  -- Copied from the routine at start, so renames and edits do not change the session.
  routine_title text not null,
  -- Copy of routines.exercises at start: [{ "name", "sets", "reps"?, ... }], in order.
  exercises jsonb not null,
  status public.workout_session_status not null default 'in_progress',
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  abandoned_at timestamptz,
  updated_at timestamptz not null default now(),

  constraint workout_sessions_exercises_present
    check (jsonb_typeof(exercises) = 'array' and jsonb_array_length(exercises) between 1 and 50),
  -- completed_at exists exactly when the session is completed; abandoned_at when abandoned.
  constraint workout_sessions_completed_at_matches_status
    check ((status = 'completed') = (completed_at is not null)),
  constraint workout_sessions_abandoned_at_matches_status
    check ((status = 'abandoned') = (abandoned_at is not null)),
  constraint workout_sessions_ended_after_start
    check (coalesce(completed_at, abandoned_at, started_at) >= started_at)
);
comment on table public.workout_sessions is
  'Workout sessions. Written only through the workout session functions; users read their own.';

-- One active session per user and routine; finishing or abandoning frees the slot.
create unique index workout_sessions_one_in_progress_per_routine
  on public.workout_sessions (user_id, routine_id)
  where status = 'in_progress';

-- "My sessions, newest first", optionally by status.
create index workout_sessions_user_status_started_idx
  on public.workout_sessions (user_id, status, started_at desc);

-- Keeps the ON DELETE RESTRICT check on routines fast.
create index workout_sessions_routine_id_idx
  on public.workout_sessions (routine_id);

create trigger workout_sessions_set_updated_at
  before update on public.workout_sessions
  for each row execute function public.set_updated_at();

create table public.workout_session_exercises (
  session_id uuid not null references public.workout_sessions (id) on delete cascade,
  -- 1..n: the exercise's place in the snapshot (exercises->(position - 1)).
  position smallint not null,
  -- The exercise's `sets` in the snapshot, so progress can be validated on its own.
  target_sets smallint not null,
  completed_sets smallint not null default 0,
  -- Set when completed_sets reaches target_sets; cleared if progress is lowered.
  completed_at timestamptz,

  primary key (session_id, position),
  constraint workout_session_exercises_position_range check (position between 1 and 50),
  constraint workout_session_exercises_target_range check (target_sets between 1 and 20),
  constraint workout_session_exercises_sets_range
    check (completed_sets between 0 and target_sets),
  constraint workout_session_exercises_done_matches_sets
    check ((completed_sets = target_sets) = (completed_at is not null))
);
comment on table public.workout_session_exercises is
  'Per-exercise progress of a workout session, in routine order (position 1..n).';

-- ---------------------------------------------------------------------------
-- Guards: ended sessions are immutable, completion needs every exercise done
-- ---------------------------------------------------------------------------

create function public.guard_workout_session()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.status <> 'in_progress' then
      raise exception 'a workout session must start in progress'
        using errcode = 'object_not_in_prerequisite_state';
    end if;
    return new;
  end if;

  if old.status <> 'in_progress' then
    raise exception 'workout session is already %', old.status
      using errcode = 'object_not_in_prerequisite_state';
  end if;

  if new.id <> old.id
     or new.user_id <> old.user_id
     or new.routine_id <> old.routine_id
     or new.routine_title <> old.routine_title
     or new.exercises <> old.exercises
     or new.started_at <> old.started_at then
    raise exception 'the owner, routine and exercise snapshot of a workout session cannot change'
      using errcode = 'insufficient_privilege';
  end if;

  if new.status = 'completed' and exists (
    select 1
    from public.workout_session_exercises
    where session_id = new.id and completed_at is null
  ) then
    raise exception 'all exercises must be completed first'
      using errcode = 'object_not_in_prerequisite_state';
  end if;

  return new;
end;
$$;

create trigger workout_sessions_guard
  before insert or update on public.workout_sessions
  for each row execute function public.guard_workout_session();

create function public.guard_workout_session_exercise()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  session_status public.workout_session_status;
begin
  select status into session_status
  from public.workout_sessions
  where id = new.session_id;

  if session_status is distinct from 'in_progress' then
    raise exception 'workout session is not in progress'
      using errcode = 'object_not_in_prerequisite_state';
  end if;

  if tg_op = 'UPDATE' and (
    new.session_id <> old.session_id
    or new.position <> old.position
    or new.target_sets <> old.target_sets
  ) then
    raise exception 'the position and target of an exercise cannot change'
      using errcode = 'insufficient_privilege';
  end if;

  return new;
end;
$$;

create trigger workout_session_exercises_guard
  before insert or update on public.workout_session_exercises
  for each row execute function public.guard_workout_session_exercise();

-- ---------------------------------------------------------------------------
-- Functions (the only write path)
-- ---------------------------------------------------------------------------
--
-- SECURITY DEFINER because users have no write privileges on these tables. Each function
-- takes the user from auth.uid() (never from an argument) and only touches that user's rows.
-- Errors use the codes the API maps: no_data_found (404), object_not_in_prerequisite_state
-- (409), unique_violation (409), invalid_parameter_value (422), insufficient_privilege (403).

-- Starts a session for a published routine and snapshots its exercises.
create function public.start_workout_session(target_routine_id uuid)
returns public.workout_sessions
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  rt public.routines;
  ws public.workout_sessions;
begin
  if caller is null then
    raise exception 'sign in to start a workout'
      using errcode = 'insufficient_privilege';
  end if;

  select * into rt
  from public.routines
  where id = target_routine_id and status = 'published';
  if not found then
    raise exception 'routine not found'
      using errcode = 'no_data_found';
  end if;

  -- Raises unique_violation if this user already has this routine in progress.
  insert into public.workout_sessions (user_id, routine_id, routine_title, exercises)
  values (caller, rt.id, rt.title, rt.exercises)
  returning * into ws;

  insert into public.workout_session_exercises (session_id, position, target_sets)
  select ws.id, item.ordinality, (item.exercise ->> 'sets')::smallint
  from jsonb_array_elements(rt.exercises) with ordinality as item (exercise, ordinality);

  return ws;
end;
$$;

-- Records how many sets of one exercise are done (0..its target), only while in progress.
create function public.record_workout_progress(
  target_session_id uuid,
  exercise_position integer,
  sets_done integer
)
returns public.workout_session_exercises
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  ws public.workout_sessions;
  progress public.workout_session_exercises;
begin
  if caller is null then
    raise exception 'sign in to record progress'
      using errcode = 'insufficient_privilege';
  end if;

  -- Locking the session serializes progress against completion and abandonment.
  select * into ws
  from public.workout_sessions
  where id = target_session_id and user_id = caller
  for update;
  if not found then
    raise exception 'workout session not found'
      using errcode = 'no_data_found';
  end if;
  if ws.status <> 'in_progress' then
    raise exception 'workout session is already %', ws.status
      using errcode = 'object_not_in_prerequisite_state';
  end if;

  select * into progress
  from public.workout_session_exercises
  where session_id = ws.id and position = exercise_position;
  if not found then
    raise exception 'exercise not found'
      using errcode = 'no_data_found';
  end if;
  if sets_done is null or sets_done < 0 or sets_done > progress.target_sets then
    raise exception 'completed sets must be between 0 and %', progress.target_sets
      using errcode = 'invalid_parameter_value';
  end if;

  update public.workout_session_exercises
  set completed_sets = sets_done,
      completed_at = case when sets_done = progress.target_sets then now() end
  where session_id = ws.id and position = exercise_position
  returning * into progress;

  update public.workout_sessions set updated_at = now() where id = ws.id;

  return progress;
end;
$$;

-- Completes a session. Fails, changing nothing, unless it is in progress and every
-- exercise has all its sets done.
create function public.complete_workout_session(target_session_id uuid)
returns public.workout_sessions
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  ws public.workout_sessions;
begin
  if caller is null then
    raise exception 'sign in to complete a workout'
      using errcode = 'insufficient_privilege';
  end if;

  select * into ws
  from public.workout_sessions
  where id = target_session_id and user_id = caller
  for update;
  if not found then
    raise exception 'workout session not found'
      using errcode = 'no_data_found';
  end if;
  if ws.status <> 'in_progress' then
    raise exception 'workout session is already %', ws.status
      using errcode = 'object_not_in_prerequisite_state';
  end if;
  if exists (
    select 1
    from public.workout_session_exercises
    where session_id = ws.id and completed_at is null
  ) then
    raise exception 'all exercises must be completed first'
      using errcode = 'object_not_in_prerequisite_state';
  end if;

  update public.workout_sessions
  set status = 'completed', completed_at = now()
  where id = ws.id
  returning * into ws;

  return ws;
end;
$$;

-- Abandons a session that is in progress. It never counts as a completed workout.
create function public.abandon_workout_session(target_session_id uuid)
returns public.workout_sessions
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  ws public.workout_sessions;
begin
  if caller is null then
    raise exception 'sign in to abandon a workout'
      using errcode = 'insufficient_privilege';
  end if;

  select * into ws
  from public.workout_sessions
  where id = target_session_id and user_id = caller
  for update;
  if not found then
    raise exception 'workout session not found'
      using errcode = 'no_data_found';
  end if;
  if ws.status <> 'in_progress' then
    raise exception 'workout session is already %', ws.status
      using errcode = 'object_not_in_prerequisite_state';
  end if;

  update public.workout_sessions
  set status = 'abandoned', abandoned_at = now()
  where id = ws.id
  returning * into ws;

  return ws;
end;
$$;

revoke execute on function public.start_workout_session(uuid) from public, anon;
revoke execute on function public.record_workout_progress(uuid, integer, integer) from public, anon;
revoke execute on function public.complete_workout_session(uuid) from public, anon;
revoke execute on function public.abandon_workout_session(uuid) from public, anon;
grant execute on function public.start_workout_session(uuid) to authenticated;
grant execute on function public.record_workout_progress(uuid, integer, integer) to authenticated;
grant execute on function public.complete_workout_session(uuid) to authenticated;
grant execute on function public.abandon_workout_session(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Privileges and row-level security
-- ---------------------------------------------------------------------------

revoke all on public.workout_sessions, public.workout_session_exercises
  from anon, authenticated;
grant select on public.workout_sessions, public.workout_session_exercises to authenticated;

alter table public.workout_sessions enable row level security;
alter table public.workout_session_exercises enable row level security;

create policy "Users can read their own workout sessions"
  on public.workout_sessions for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can read progress of their own workout sessions"
  on public.workout_session_exercises for select to authenticated
  using (
    exists (
      select 1
      from public.workout_sessions
      where workout_sessions.id = workout_session_exercises.session_id
        and workout_sessions.user_id = (select auth.uid())
    )
  );
