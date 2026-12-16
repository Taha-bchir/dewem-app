-- Coach applications and admin review for Sprint 2.
--
-- * public.coach_applications: a member's request to become a coach. New rows are always
--   'pending'; applicants can never change the status themselves.
-- * public.review_coach_application(): the only way to approve or reject. Admin-only; on
--   approval it grants the 'coach' role in the same transaction.
-- * public.list_active_coaches(): coach discovery. Only approved applicants who still hold
--   the coach role and whose account is active are listed.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

create type public.coach_application_status as enum ('pending', 'approved', 'rejected');
comment on type public.coach_application_status is
  'Review state of a coach application. Changed only by review_coach_application().';

create type public.age_group as enum ('children', 'teens', 'adults', 'seniors');
comment on type public.age_group is
  'Age groups a coach serves. Values match the API contract''s age group strings.';

-- ---------------------------------------------------------------------------
-- Table
-- ---------------------------------------------------------------------------

create table public.coach_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  status public.coach_application_status not null default 'pending',
  headline text not null,
  bio text not null,
  qualifications text not null,
  experience_years smallint not null,
  specialties public.fitness_goal[] not null,
  age_groups public.age_group[] not null,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  decision_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint coach_applications_headline_length
    check (headline = btrim(headline) and char_length(headline) between 1 and 80),
  constraint coach_applications_bio_length
    check (bio = btrim(bio) and char_length(bio) between 1 and 2000),
  constraint coach_applications_qualifications_length
    check (qualifications = btrim(qualifications) and char_length(qualifications) between 1 and 2000),
  constraint coach_applications_experience_range
    check (experience_years between 0 and 60),
  constraint coach_applications_specialties_present
    check (cardinality(specialties) between 1 and 6),
  constraint coach_applications_age_groups_present
    check (cardinality(age_groups) between 1 and 4),
  -- A decision always records when it was made; a pending application has none.
  constraint coach_applications_decision_recorded
    check ((status = 'pending') = (reviewed_at is null)),
  constraint coach_applications_reason_only_on_rejection
    check (decision_reason is null or status = 'rejected'),
  constraint coach_applications_not_self_reviewed
    check (reviewed_by is null or reviewed_by <> user_id)
);
comment on table public.coach_applications is
  'Coach applications. Applicants insert pending rows; only admins decide, through review_coach_application().';

-- At most one open (pending or approved) application per user. Rejected users may reapply.
create unique index coach_applications_one_open_per_user
  on public.coach_applications (user_id)
  where status in ('pending', 'approved');

create index coach_applications_status_idx
  on public.coach_applications (status, created_at desc);

create index coach_applications_user_id_idx
  on public.coach_applications (user_id, created_at desc);

create trigger coach_applications_set_updated_at
  before update on public.coach_applications
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Functions
-- ---------------------------------------------------------------------------

-- Approves or rejects a pending application. SECURITY DEFINER because it writes the status
-- and user_roles, which signed-in users cannot; it checks the caller is an admin first.
create function public.review_coach_application(
  application_id uuid,
  decision public.coach_application_status,
  reason text default null
)
returns public.coach_applications
language plpgsql
security definer
set search_path = ''
as $$
declare
  reviewer uuid := (select auth.uid());
  application public.coach_applications;
begin
  if reviewer is null or not public.has_role('admin') then
    raise exception 'only admins can review coach applications'
      using errcode = 'insufficient_privilege';
  end if;
  if decision not in ('approved', 'rejected') then
    raise exception 'decision must be approved or rejected'
      using errcode = 'invalid_parameter_value';
  end if;

  select * into application
  from public.coach_applications
  where id = application_id
  for update;

  if not found then
    raise exception 'coach application not found'
      using errcode = 'no_data_found';
  end if;
  if application.user_id = reviewer then
    raise exception 'admins cannot review their own coach application'
      using errcode = 'insufficient_privilege';
  end if;
  if application.status <> 'pending' then
    raise exception 'coach application has already been reviewed'
      using errcode = 'object_not_in_prerequisite_state';
  end if;

  update public.coach_applications
  set status = decision,
      reviewed_by = reviewer,
      reviewed_at = now(),
      decision_reason = case
        when decision = 'rejected' then nullif(btrim(reason), '')
      end
  where id = application_id
  returning * into application;

  if decision = 'approved' then
    -- Audited by the user_roles trigger, with the reviewer as the actor.
    insert into public.user_roles (user_id, role, granted_by)
    values (application.user_id, 'coach', reviewer)
    on conflict (user_id, role) do nothing;
  end if;

  return application;
end;
$$;

revoke execute on function public.review_coach_application(uuid, public.coach_application_status, text)
  from public, anon;
grant execute on function public.review_coach_application(uuid, public.coach_application_status, text)
  to authenticated;

-- Active coach discovery. SECURITY DEFINER so members see approved coaches' public details
-- without being able to read other applications or profiles directly.
create function public.list_active_coaches()
returns table (
  user_id uuid,
  display_name text,
  headline text,
  bio text,
  qualifications text,
  experience_years smallint,
  specialties public.fitness_goal[],
  age_groups public.age_group[],
  approved_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    application.user_id,
    profile.display_name,
    application.headline,
    application.bio,
    application.qualifications,
    application.experience_years,
    application.specialties,
    application.age_groups,
    application.reviewed_at
  from public.coach_applications as application
  join public.profiles as profile on profile.id = application.user_id
  where application.status = 'approved'
    and profile.status = 'active'
    and exists (
      select 1
      from public.user_roles as role
      where role.user_id = application.user_id
        and role.role = 'coach'
    )
  order by application.reviewed_at desc;
$$;

revoke execute on function public.list_active_coaches() from public, anon;
grant execute on function public.list_active_coaches() to authenticated;

-- ---------------------------------------------------------------------------
-- Privileges and row-level security
-- ---------------------------------------------------------------------------

revoke all on public.coach_applications from anon, authenticated;

grant select on public.coach_applications to authenticated;
-- Applicants supply only the application itself: status and review columns keep their
-- defaults, so a new application is always pending and unreviewed.
grant insert (user_id, headline, bio, qualifications, experience_years, specialties, age_groups)
  on public.coach_applications to authenticated;

alter table public.coach_applications enable row level security;

create policy "Users can read their own coach applications"
  on public.coach_applications for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Admins can read all coach applications"
  on public.coach_applications for select to authenticated
  using ((select public.has_role('admin')));

create policy "Users can submit their own coach application"
  on public.coach_applications for insert to authenticated
  with check ((select auth.uid()) = user_id and status = 'pending');
