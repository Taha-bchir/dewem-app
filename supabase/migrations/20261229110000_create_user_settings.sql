-- Time zone setting and workout history index for Sprint 3.
--
-- * public.user_settings: account settings that decide how data is shown. For now only the
--   time zone, which says when a day starts and ends for this user.
-- * An index for "my completed workouts, latest first".
--
-- A user without a row uses UTC. The table is separate from public.profiles because every
-- signed-in request reads the profile, and only date-based features need these settings.

create table public.user_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  -- IANA name, for example 'Europe/Paris' or 'UTC'. The API checks that the zone exists;
  -- a check constraint cannot look it up, so it only refuses what cannot be a name.
  time_zone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint user_settings_time_zone_format
    check (time_zone ~ '^[A-Za-z][A-Za-z0-9_+/-]{0,63}$')
);
comment on table public.user_settings is
  'Settings of each account, such as its time zone. Users manage only their own row.';

create trigger user_settings_set_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();

revoke all on public.user_settings from anon, authenticated;
grant select on public.user_settings to authenticated;
grant insert (user_id, time_zone) on public.user_settings to authenticated;
-- user_id is included because an upsert through the Data API sets every column it sends.
-- The policy below still refuses any row that is not the caller's own.
grant update (user_id, time_zone) on public.user_settings to authenticated;

alter table public.user_settings enable row level security;

create policy "Users can read their own settings"
  on public.user_settings for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can add their own settings"
  on public.user_settings for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can change their own settings"
  on public.user_settings for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- "My completed workouts, latest first", optionally between two dates.
create index workout_sessions_user_completed_idx
  on public.workout_sessions (user_id, completed_at desc, id desc)
  where status = 'completed';
