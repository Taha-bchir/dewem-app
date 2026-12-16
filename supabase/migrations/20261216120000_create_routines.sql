-- Workout routines for Sprint 2.
--
-- * public.routines: routines written by admins. New routines are drafts; only published
--   routines are visible outside the admin area.
-- * public.routine_events: append-only audit log of creation, edits and publication changes.
--
-- Signed-in users can read published routines only. Admins can read every routine and
-- create, edit, publish and unpublish them. Routines are never deleted: they are unpublished.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

create type public.routine_status as enum ('draft', 'published');
comment on type public.routine_status is
  'Publication state of a routine. Only published routines reach the member library.';

create type public.training_level as enum ('beginner', 'intermediate', 'advanced');
comment on type public.training_level is
  'Training experience level. Values match the API contract''s level strings.';

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.routines (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  level public.training_level not null,
  goal public.fitness_goal not null,
  duration_minutes smallint not null,
  -- [{ "name", "sets", "reps"?, "durationSeconds"?, "restSeconds"?, "notes"? }], validated by the API.
  exercises jsonb not null,
  status public.routine_status not null default 'draft',
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint routines_title_length
    check (title = btrim(title) and char_length(title) between 1 and 120),
  constraint routines_description_length
    check (description = btrim(description) and char_length(description) between 1 and 2000),
  constraint routines_duration_range
    check (duration_minutes between 5 and 240),
  constraint routines_exercises_present
    check (jsonb_typeof(exercises) = 'array' and jsonb_array_length(exercises) between 1 and 50),
  constraint routines_published_at_matches_status
    check ((status = 'published') = (published_at is not null))
);
comment on table public.routines is
  'Workout routines. Written by admins; members see published rows only.';

create index routines_library_idx
  on public.routines (goal, level, published_at desc)
  where status = 'published';

create index routines_status_idx
  on public.routines (status, updated_at desc);

create table public.routine_events (
  id bigint generated always as identity primary key,
  -- No foreign keys: the history must survive the routine or actor being deleted.
  routine_id uuid not null,
  action text not null,
  actor_id uuid,
  occurred_at timestamptz not null default now(),

  constraint routine_events_action_valid
    check (action in ('created', 'updated', 'published', 'unpublished'))
);
comment on table public.routine_events is
  'Append-only audit log of routine creation, edits and publication changes.';

create index routine_events_routine_id_idx
  on public.routine_events (routine_id, occurred_at desc);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

create trigger routines_set_updated_at
  before update on public.routines
  for each row execute function public.set_updated_at();

-- The database owns publication state: a new routine is always a draft, and published_at
-- is set when a routine is published and cleared when it is unpublished.
create function public.track_routine_publication()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.status := 'draft';
    new.published_at := null;
    return new;
  end if;

  if new.status = 'published' and old.status <> 'published' then
    new.published_at := now();
  elsif new.status = 'draft' then
    new.published_at := null;
  else
    new.published_at := old.published_at;
  end if;
  return new;
end;
$$;

create trigger routines_track_publication
  before insert or update on public.routines
  for each row execute function public.track_routine_publication();

create function public.log_routine_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := coalesce(new.updated_by, (select auth.uid()));
begin
  insert into public.routine_events (routine_id, action, actor_id)
  values (
    new.id,
    case
      when tg_op = 'INSERT' then 'created'
      when new.status is distinct from old.status and new.status = 'published' then 'published'
      when new.status is distinct from old.status then 'unpublished'
      else 'updated'
    end,
    actor
  );
  return new;
end;
$$;

create trigger routines_audit
  after insert or update on public.routines
  for each row execute function public.log_routine_change();

-- ---------------------------------------------------------------------------
-- Privileges and row-level security
-- ---------------------------------------------------------------------------

revoke all on public.routines, public.routine_events from anon, authenticated;

grant select on public.routines to authenticated;
grant insert (title, description, level, goal, duration_minutes, exercises, created_by, updated_by)
  on public.routines to authenticated;
grant update (title, description, level, goal, duration_minutes, exercises, status, updated_by)
  on public.routines to authenticated;
grant select on public.routine_events to authenticated;

alter table public.routines enable row level security;
alter table public.routine_events enable row level security;

create policy "Signed-in users can read published routines"
  on public.routines for select to authenticated
  using (status = 'published');

create policy "Admins can read all routines"
  on public.routines for select to authenticated
  using ((select public.has_role('admin')));

create policy "Admins can create routines"
  on public.routines for insert to authenticated
  with check (
    (select public.has_role('admin'))
    and created_by = (select auth.uid())
    and updated_by = (select auth.uid())
  );

create policy "Admins can update routines"
  on public.routines for update to authenticated
  using ((select public.has_role('admin')))
  with check (
    (select public.has_role('admin'))
    and updated_by = (select auth.uid())
  );

create policy "Admins can read routine history"
  on public.routine_events for select to authenticated
  using ((select public.has_role('admin')));
