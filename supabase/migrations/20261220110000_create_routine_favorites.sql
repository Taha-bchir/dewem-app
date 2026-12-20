-- Favorite routines for Sprint 2.
--
-- * public.routine_favorites: one row per user and favorited routine.
--
-- Every row belongs to one account: users can only read, add and remove their own
-- favorites, and only published routines can be favorited. Favorites are never updated.
-- A favorite of a routine that is later unpublished stays stored, but the member cannot
-- read the routine, so the API's list drops it; it returns if the routine is republished.

create table public.routine_favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  routine_id uuid not null references public.routines (id) on delete cascade,
  created_at timestamptz not null default now(),

  -- A routine is either a favorite or not: it cannot be stored twice for one user.
  primary key (user_id, routine_id)
);
comment on table public.routine_favorites is
  'Routines each user has marked as a favorite. Users manage only their own rows.';

-- "My favorites, newest first."
create index routine_favorites_user_created_idx
  on public.routine_favorites (user_id, created_at desc);

-- Deleting a routine removes its favorites; this index keeps that cascade fast.
create index routine_favorites_routine_id_idx
  on public.routine_favorites (routine_id);

-- ---------------------------------------------------------------------------
-- Privileges and row-level security
-- ---------------------------------------------------------------------------

revoke all on public.routine_favorites from anon, authenticated;
grant select, insert, delete on public.routine_favorites to authenticated;

alter table public.routine_favorites enable row level security;

create policy "Users can read their own favorites"
  on public.routine_favorites for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can favorite published routines"
  on public.routine_favorites for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.routines
      where routines.id = routine_favorites.routine_id
        and routines.status = 'published'
    )
  );

create policy "Users can remove their own favorites"
  on public.routine_favorites for delete to authenticated
  using ((select auth.uid()) = user_id);
