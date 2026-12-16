-- Account fitness goals for Sprint 2.
--
-- * public.fitness_goal: the goals a member can pick during onboarding or in settings.
-- * public.user_fitness_goals: one row per user and chosen goal.
-- * public.set_fitness_goals(): replaces the caller's selection in one transaction.
--
-- Every row belongs to one account: users can only read and change their own goals.

create type public.fitness_goal as enum (
  'weight_loss',
  'muscle_building',
  'strength',
  'endurance',
  'general_fitness',
  'mobility'
);
comment on type public.fitness_goal is
  'Supported fitness goals. Values match the API contract''s goal strings.';

create table public.user_fitness_goals (
  user_id uuid not null references public.profiles (id) on delete cascade,
  goal public.fitness_goal not null,
  created_at timestamptz not null default now(),

  -- A goal is either selected or not: it cannot be stored twice for one user.
  primary key (user_id, goal)
);
comment on table public.user_fitness_goals is
  'Fitness goals chosen by each user. Replaced as a whole through set_fitness_goals().';

-- Replaces the signed-in user's goals with the given set. Goals kept from the previous
-- selection keep their created_at. Runs as the caller, so row-level security still applies.
create function public.set_fitness_goals(goals public.fitness_goal[])
returns setof public.user_fitness_goals
language plpgsql
security invoker
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
begin
  if caller is null then
    raise exception 'set_fitness_goals requires a signed-in user'
      using errcode = 'insufficient_privilege';
  end if;
  if goals is null or cardinality(goals) = 0 then
    raise exception 'choose at least one fitness goal'
      using errcode = 'invalid_parameter_value';
  end if;

  delete from public.user_fitness_goals
  where user_id = caller
    and goal <> all (goals);

  insert into public.user_fitness_goals (user_id, goal)
  select caller, chosen
  from unnest(goals) as chosen
  on conflict (user_id, goal) do nothing;

  return query
    select *
    from public.user_fitness_goals
    where user_id = caller
    order by goal;
end;
$$;

revoke execute on function public.set_fitness_goals(public.fitness_goal[]) from public, anon;
grant execute on function public.set_fitness_goals(public.fitness_goal[]) to authenticated;

-- ---------------------------------------------------------------------------
-- Privileges and row-level security
-- ---------------------------------------------------------------------------

revoke all on public.user_fitness_goals from anon, authenticated;
grant select, insert, delete on public.user_fitness_goals to authenticated;

alter table public.user_fitness_goals enable row level security;

create policy "Users can read their own fitness goals"
  on public.user_fitness_goals for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can add their own fitness goals"
  on public.user_fitness_goals for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can remove their own fitness goals"
  on public.user_fitness_goals for delete to authenticated
  using ((select auth.uid()) = user_id);
