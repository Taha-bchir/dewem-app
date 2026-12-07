-- Users and roles for Sprint 1.
--
-- * public.profiles: one row per Supabase Auth user, created automatically at sign-up.
-- * public.user_roles: the roles a user holds. Every user gets 'member' at sign-up;
--   'coach' and 'admin' are granted only by trusted server-side code.
-- * public.user_role_events: append-only audit log of role grants and revocations.
--
-- Roles never come from the browser: sign-up metadata is read for the display name only,
-- and signed-in users cannot write to user_roles.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

create type public.app_role as enum ('member', 'coach', 'admin');
comment on type public.app_role is
  'Application roles. Values match the API contract''s role strings.';

create type public.account_status as enum ('active', 'suspended');
comment on type public.account_status is
  'Whether the account may use the product. Changed only by trusted server-side code.';

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  status public.account_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint profiles_display_name_trimmed
    check (display_name = btrim(display_name)),
  constraint profiles_display_name_length
    check (char_length(display_name) between 1 and 50)
);
comment on table public.profiles is
  'Application profile for each Supabase Auth user. Email and password stay in auth.users.';

create table public.user_roles (
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.app_role not null,
  granted_by uuid references public.profiles (id) on delete set null,
  granted_at timestamptz not null default now(),

  -- One row per user and role: the same role cannot be granted twice.
  primary key (user_id, role),
  -- Nobody can grant a role to themselves.
  constraint user_roles_not_self_granted
    check (granted_by is null or granted_by <> user_id)
);
comment on table public.user_roles is
  'Roles held by each user. Written only by trusted server-side code; rows are never updated.';

create index user_roles_role_idx on public.user_roles (role);

create table public.user_role_events (
  id bigint generated always as identity primary key,
  -- No foreign keys: the history must survive the user or actor being deleted.
  user_id uuid not null,
  role public.app_role not null,
  action text not null,
  actor_id uuid,
  occurred_at timestamptz not null default now(),

  constraint user_role_events_action_valid check (action in ('granted', 'revoked'))
);
comment on table public.user_role_events is
  'Append-only audit log of role grants and revocations.';
comment on column public.user_role_events.actor_id is
  'Who made the change, when known: granted_by, the app.actor_id setting, or auth.uid().';

create index user_role_events_user_id_idx on public.user_role_events (user_id, occurred_at desc);

-- ---------------------------------------------------------------------------
-- Functions and triggers
-- ---------------------------------------------------------------------------

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Creates the profile and the default 'member' role when someone signs up.
-- The display name is cleaned so that bad sign-up metadata can never block a sign-up.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_name text := btrim(left(btrim(new.raw_user_meta_data ->> 'display_name'), 50));
begin
  insert into public.profiles (id, display_name)
  values (new.id, nullif(requested_name, ''))
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'member')
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Role changes are a revoke (delete) followed by a grant (insert), so both are audited.
-- The one allowed update is granted_by becoming null when the granting user is deleted.
create function public.prevent_user_role_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.granted_by is null
     and (new.user_id, new.role, new.granted_at) = (old.user_id, old.role, old.granted_at) then
    return new;
  end if;

  raise exception 'user_roles rows cannot be updated; revoke and grant the role instead'
    using errcode = 'restrict_violation';
end;
$$;

create trigger user_roles_prevent_update
  before update on public.user_roles
  for each row execute function public.prevent_user_role_update();

-- Server code can name the acting user with: select set_config('app.actor_id', '<uuid>', true);
create function public.log_user_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  session_actor uuid := coalesce(
    nullif(current_setting('app.actor_id', true), '')::uuid,
    auth.uid()
  );
begin
  if tg_op = 'INSERT' then
    insert into public.user_role_events (user_id, role, action, actor_id)
    values (new.user_id, new.role, 'granted', coalesce(new.granted_by, session_actor));
    return new;
  end if;

  insert into public.user_role_events (user_id, role, action, actor_id)
  values (old.user_id, old.role, 'revoked', session_actor);
  return old;
end;
$$;

create trigger user_roles_audit
  after insert or delete on public.user_roles
  for each row execute function public.log_user_role_change();

-- For RLS policies. SECURITY DEFINER so policies on user_roles can call it without recursion.
create function public.has_role(required_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = (select auth.uid())
      and role = required_role
  );
$$;

revoke execute on function public.has_role(public.app_role) from public, anon;
grant execute on function public.has_role(public.app_role) to authenticated;

-- ---------------------------------------------------------------------------
-- Privileges and row-level security
-- ---------------------------------------------------------------------------

-- Supabase grants every privilege on new tables to anon and authenticated by default.
-- Start from nothing and grant back only what each role needs.
revoke all on public.profiles, public.user_roles, public.user_role_events from anon, authenticated;

-- Signed-in users can read profiles (filtered by RLS) and change only their display name.
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;

-- Roles and the audit log are read-only for signed-in users.
grant select on public.user_roles, public.user_role_events to authenticated;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.user_role_events enable row level security;

create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "Admins can read all profiles"
  on public.profiles for select to authenticated
  using ((select public.has_role('admin')));

create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Users can read their own roles"
  on public.user_roles for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Admins can read all roles"
  on public.user_roles for select to authenticated
  using ((select public.has_role('admin')));

create policy "Admins can read role history"
  on public.user_role_events for select to authenticated
  using ((select public.has_role('admin')));

-- ---------------------------------------------------------------------------
-- Backfill users who signed up before this migration
-- ---------------------------------------------------------------------------

insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;

insert into public.user_roles (user_id, role)
select id, 'member' from auth.users
on conflict (user_id, role) do nothing;
