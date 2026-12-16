-- Checks for 20261216120000_create_routines_and_exercises.sql.
-- Runs inside a single rolled-back transaction so no test data persists.

begin;

insert into auth.users (id, email, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-00000000010a', 'routine-member@test.dewem.invalid', '{"display_name": "Member"}'),
  ('00000000-0000-4000-8000-00000000010b', 'routine-admin@test.dewem.invalid', '{"display_name": "Admin"}');

insert into public.user_roles (user_id, role)
values ('00000000-0000-4000-8000-00000000010b', 'admin');

-- ---------------------------------------------------------------------------
-- Constraints and ordering invariants (as table owner)
-- ---------------------------------------------------------------------------

do $$
declare
  failed boolean;
begin
  -- Duplicate sort_order within the same routine must fail.
  failed := false;
  begin
    insert into public.routine_exercises (routine_id, exercise_id, sort_order)
    values (
      '20000000-0000-4000-8000-000000000001',
      '10000000-0000-4000-8000-000000000001',
      1
    );
  exception when unique_violation then failed := true;
  end;
  if not failed then raise exception 'FAIL: duplicate sort_order in routine was accepted'; end if;

  -- Non-positive sort_order must fail.
  failed := false;
  begin
    insert into public.routine_exercises (routine_id, exercise_id, sort_order)
    values (
      '20000000-0000-4000-8000-000000000001',
      '10000000-0000-4000-8000-000000000001',
      0
    );
  exception when check_violation then failed := true;
  end;
  if not failed then raise exception 'FAIL: zero sort_order was accepted'; end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- RLS guarantees: members only see published routines & exercises
-- ---------------------------------------------------------------------------

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000010a","role":"authenticated"}', true);

do $$
declare
  visible_routines integer;
  hidden_routines integer;
  hidden_exercises integer;
  hidden_steps integer;
  ordered_slugs text[];
begin
  select count(*) into visible_routines from public.routines;
  if visible_routines < 3 then
    raise exception 'FAIL: published routines should be readable by authenticated members';
  end if;

  select count(*) into hidden_routines from public.routines where status <> 'published';
  if hidden_routines > 0 then
    raise exception 'FAIL: draft or archived routines leaked to authenticated member';
  end if;

  select count(*) into hidden_exercises from public.exercises where status <> 'published';
  if hidden_exercises > 0 then
    raise exception 'FAIL: non-published exercises leaked to authenticated member';
  end if;

  select count(*) into hidden_steps
  from public.routine_exercises re
  join public.routines r on r.id = re.routine_id
  where r.status <> 'published';
  if hidden_steps > 0 then
    raise exception 'FAIL: routine steps for non-published routines leaked';
  end if;

  select array_agg(e.slug order by re.sort_order asc)
  into ordered_slugs
  from public.routine_exercises re
  join public.exercises e on e.id = re.exercise_id
  where re.routine_id = '20000000-0000-4000-8000-000000000001';

  if ordered_slugs <> array[
    'thoracic-open-book-rotation',
    'incline-dumbbell-press',
    'chest-supported-dumbbell-row',
    'cable-face-pull'
  ] then
    raise exception 'FAIL: routine exercises returned out of sort_order sequence';
  end if;
end;
$$;

-- Members cannot write routines.
do $$
declare
  failed boolean := false;
begin
  begin
    insert into public.routines (slug, title, level, status)
    values ('member-injected-routine', 'Injected', 'beginner', 'published');
  exception when insufficient_privilege then failed := true;
  end;
  if not failed then raise exception 'FAIL: authenticated member wrote to routines'; end if;
end;
$$;

-- Admins can still see draft & archived routines.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000010b","role":"authenticated"}', true);

do $$
declare
  draft_count integer;
begin
  select count(*) into draft_count from public.routines where status = 'draft';
  if draft_count = 0 then
    raise exception 'FAIL: admin should be able to inspect draft routines';
  end if;
end;
$$;

reset role;
rollback;

select 'all checks passed' as status;
