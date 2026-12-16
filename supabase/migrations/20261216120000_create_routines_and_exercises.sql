-- Routines, exercise catalog, and ordered routine prescriptions.
-- Members can read only published routines and exercises; admins retain full
-- catalog visibility and write access.

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public' and t.typname = 'content_status'
  ) then
    create type public.content_status as enum ('draft', 'published', 'archived');
  end if;
end;
$$;

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  summary text,
  primary_muscle text not null,
  secondary_muscles text[] not null default '{}'::text[],
  equipment text not null default 'bodyweight',
  difficulty text not null default 'beginner',
  instructions text[] not null default '{}'::text[],
  safety_notes text,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exercises_slug_valid check (
    slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) between 2 and 80
  ),
  constraint exercises_name_valid check (
    btrim(name) = name and char_length(name) between 1 and 120
  ),
  constraint exercises_primary_muscle_valid check (
    btrim(primary_muscle) = primary_muscle and char_length(primary_muscle) between 1 and 60
  ),
  constraint exercises_equipment_valid check (
    btrim(equipment) = equipment and char_length(equipment) between 1 and 60
  ),
  constraint exercises_difficulty_valid check (
    difficulty in ('beginner', 'intermediate', 'advanced')
  )
);

comment on table public.exercises is 'Canonical exercise definitions with optional form instructions and safety notes.';

create table public.routines (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  summary text,
  goal text,
  level text not null default 'beginner',
  focus_area text,
  estimated_minutes integer,
  equipment_required text[] not null default '{}'::text[],
  coach_note text,
  status public.content_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint routines_slug_valid check (
    slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) between 2 and 80
  ),
  constraint routines_title_valid check (
    btrim(title) = title and char_length(title) between 1 and 140
  ),
  constraint routines_level_valid check (
    level in ('beginner', 'intermediate', 'advanced')
  ),
  constraint routines_estimated_minutes_valid check (
    estimated_minutes is null or estimated_minutes between 1 and 240
  )
);

comment on table public.routines is 'Workout routines; only rows with status = published are exposed to members.';

create table public.routine_exercises (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null references public.routines(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete restrict,
  sort_order integer not null,
  sets integer,
  reps text,
  duration_seconds integer,
  rest_seconds integer,
  tempo text,
  prescription_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint routine_exercises_order_positive check (sort_order >= 1),
  constraint routine_exercises_unique_order unique (routine_id, sort_order),
  constraint routine_exercises_sets_positive check (sets is null or sets between 1 and 30),
  constraint routine_exercises_duration_positive check (
    duration_seconds is null or duration_seconds between 1 and 7200
  ),
  constraint routine_exercises_rest_non_negative check (
    rest_seconds is null or rest_seconds between 0 and 1800
  ),
  constraint routine_exercises_reps_trimmed check (
    reps is null or (btrim(reps) = reps and char_length(reps) between 1 and 40)
  ),
  constraint routine_exercises_tempo_trimmed check (
    tempo is null or (btrim(tempo) = tempo and char_length(tempo) between 1 and 30)
  )
);

comment on table public.routine_exercises is 'Ordered exercise steps and per-routine prescription details.';

create index exercises_status_muscle_idx
  on public.exercises (status, primary_muscle);

create index routines_status_level_idx
  on public.routines (status, level, published_at desc);

create index routine_exercises_routine_order_idx
  on public.routine_exercises (routine_id, sort_order asc);

create trigger exercises_set_updated_at
before update on public.exercises
for each row execute function public.set_updated_at();

create trigger routines_set_updated_at
before update on public.routines
for each row execute function public.set_updated_at();

create trigger routine_exercises_set_updated_at
before update on public.routine_exercises
for each row execute function public.set_updated_at();

alter table public.exercises enable row level security;
alter table public.routines enable row level security;
alter table public.routine_exercises enable row level security;

revoke all on public.exercises from anon, authenticated;
revoke all on public.routines from anon, authenticated;
revoke all on public.routine_exercises from anon, authenticated;

grant select on public.exercises to authenticated;
grant select on public.routines to authenticated;
grant select on public.routine_exercises to authenticated;

create policy exercises_select_published
  on public.exercises
  for select
  to authenticated
  using (
    status = 'published'
    or (select public.has_role('admin'))
  );

create policy exercises_admin_write
  on public.exercises
  for all
  to authenticated
  using ((select public.has_role('admin')))
  with check ((select public.has_role('admin')));

create policy routines_select_published
  on public.routines
  for select
  to authenticated
  using (
    status = 'published'
    or (select public.has_role('admin'))
  );

create policy routines_admin_write
  on public.routines
  for all
  to authenticated
  using ((select public.has_role('admin')))
  with check ((select public.has_role('admin')));

create policy routine_exercises_select_published
  on public.routine_exercises
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.routines r
      where r.id = routine_id
        and r.status = 'published'
    )
    or (select public.has_role('admin'))
  );

create policy routine_exercises_admin_write
  on public.routine_exercises
  for all
  to authenticated
  using ((select public.has_role('admin')))
  with check ((select public.has_role('admin')));

-- ---------------------------------------------------------------------------
-- Initial reviewed catalog seed data (published + draft/archived controls)
-- ---------------------------------------------------------------------------

insert into public.exercises (
  id,
  slug,
  name,
  summary,
  primary_muscle,
  secondary_muscles,
  equipment,
  difficulty,
  instructions,
  safety_notes,
  status
)
values
  (
    '10000000-0000-4000-8000-000000000001',
    'thoracic-open-book-rotation',
    'Thoracic Open-Book Rotation',
    'Controlled upper-back mobility drill to prep posture before pressing.',
    'Upper Back',
    array['Shoulders', 'Obliques'],
    'bodyweight',
    'beginner',
    array[
      'Lie on your side with knees bent at 90 degrees and arms extended straight ahead.',
      'Inhale to lengthen your spine, then slowly sweep the top arm across your chest toward the opposite floor.',
      'Exhale at the end range while keeping both knees stacked together, then return under control.'
    ],
    'Keep the lower knees pinned together so rotation comes from the mid-back, not the lumbar spine.',
    'published'
  ),
  (
    '10000000-0000-4000-8000-000000000002',
    'incline-dumbbell-press',
    'Incline Dumbbell Press',
    'Controlled clavicular chest press on a low 30-degree incline.',
    'Chest',
    array['Front Delts', 'Triceps'],
    'dumbbells',
    'intermediate',
    array[
      'Set the bench to 25-30 degrees and plant both feet firmly into the floor.',
      'Tuck your elbows roughly 45 degrees from your torso and lower the bells toward the upper chest.',
      'Press smoothly until the elbows softly lock, maintaining scapular stability.'
    ],
    'Avoid flaring elbows out to 90 degrees; stop 1-2 reps short of technical failure on solo sets.',
    'published'
  ),
  (
    '10000000-0000-4000-8000-000000000003',
    'chest-supported-dumbbell-row',
    'Chest-Supported Dumbbell Row',
    'Strict mid-back and lat row eliminating lower-back fatigue.',
    'Lats',
    array['Rhomboids', 'Rear Delts', 'Biceps'],
    'dumbbells',
    'beginner',
    array[
      'Rest your chest squarely against an incline bench with arms hanging straight down.',
      'Pull your elbows back toward your hips while squeezing your shoulder blades together.',
      'Pause briefly at peak contraction, then lower to a full stretch.'
    ],
    'Keep ribs anchored to the pad; avoid jerking the torso upward.',
    'published'
  ),
  (
    '10000000-0000-4000-8000-000000000004',
    'cable-face-pull',
    'Cable Face Pull',
    'External rotation and rear-delt finisher for shoulder health.',
    'Rear Delts',
    array['Mid Traps', 'Rotator Cuff'],
    'cable',
    'beginner',
    array[
      'Set a rope attachment at upper-chest height and step back into a staggered stance.',
      'Pull the handles toward your forehead while rotating your knuckles back beside your ears.',
      'Hold the end position for one full beat before returning slowly.'
    ],
    null,
    'published'
  ),
  (
    '10000000-0000-4000-8000-000000000005',
    'goblet-squat',
    'Goblet Squat',
    'Front-loaded squat reinforcing upright posture and deep knee flexion.',
    'Quads',
    array['Glutes', 'Core'],
    'dumbbells',
    'beginner',
    array[
      'Hold one dumbbell vertically against your sternum with elbows tucked down.',
      'Sit hips between your heels while tracking knees over the second and third toes.',
      'Drive through the whole foot to stand tall without rounding the lower back.'
    ],
    'Elevate heels slightly on a small plate if ankle mobility limits depth.',
    'published'
  ),
  (
    '10000000-0000-4000-8000-000000000006',
    'romanian-dumbbell-deadlift',
    'Romanian Dumbbell Deadlift',
    'Hip-hinge strength builder targeting hamstrings and glutes.',
    'Hamstrings',
    array['Glutes', 'Spinal Erectors'],
    'dumbbells',
    'intermediate',
    array[
      'Stand tall with dumbbells resting lightly along the front of your thighs.',
      'Push your hips straight back with soft knees until you feel a clear hamstring stretch.',
      'Drive hips forward cleanly to return to standing without hyperextending.'
    ],
    'Keep the weights close to your shins throughout; stop descent once hips stop moving back.',
    'published'
  ),
  (
    '10000000-0000-4000-8000-000000000007',
    'dead-bug-core-brace',
    'Dead Bug Core Brace',
    'Anti-extension core drill synchronizing breath and pelvic control.',
    'Core',
    array['Hip Flexors'],
    'bodyweight',
    'beginner',
    '{}'::text[],
    null,
    'published'
  ),
  (
    '10000000-0000-4000-8000-000000000008',
    'draft-plyo-box-depth-drop',
    'Plyo Box Depth Drop',
    'Draft ballistic landing drill held out of member catalog.',
    'Quads',
    array['Calves'],
    'plyo-box',
    'advanced',
    array['Step off a low box and stick an athletic landing quietly.'],
    'Draft only.',
    'draft'
  );

insert into public.routines (
  id,
  slug,
  title,
  summary,
  goal,
  level,
  focus_area,
  estimated_minutes,
  equipment_required,
  coach_note,
  status,
  published_at
)
values
  (
    '20000000-0000-4000-8000-000000000001',
    'upper-strength-posture',
    'Upper Strength & Posture',
    'Balanced upper-body session pairing thoracic prep, incline pressing, heavy rowing, and shoulder-health finishers.',
    'Strength & Hypertrophy',
    'intermediate',
    'Upper Body',
    40,
    array['Bench', 'Dumbbells', 'Cable Stack'],
    'Complete each movement in strict order. Use the opening thoracic drill to unlock overhead and pressing mechanics before loading.',
    'published',
    '2026-12-10T09:00:00Z'
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'full-body-foundation',
    'Full-Body Foundation',
    'Beginner-friendly full-body split alternating squat, hinge, horizontal pull, and core stability.',
    'Full-Body Conditioning',
    'beginner',
    'Full Body',
    35,
    array['Dumbbells'],
    'Prioritize clean range of motion over heavy weights during your first two weeks.',
    'published',
    '2026-12-11T09:00:00Z'
  ),
  (
    '20000000-0000-4000-8000-000000000003',
    'mobility-core-reset',
    'Mobility & Core Reset',
    'Low-impact 20-minute recovery flow for upper-back posture and deep core bracing.',
    'Recovery & Mobility',
    'beginner',
    'Core & Mobility',
    20,
    array[]::text[],
    null,
    'published',
    '2026-12-12T09:00:00Z'
  ),
  (
    '20000000-0000-4000-8000-000000000004',
    'unreleased-plyo-prep',
    'Unreleased Plyometric Prep',
    'Internal coach draft still under review.',
    'Power',
    'advanced',
    'Lower Body',
    45,
    array['Plyo Box'],
    'Not ready for members yet.',
    'draft',
    null
  ),
  (
    '20000000-0000-4000-8000-000000000005',
    'archived-winter-circuit',
    'Archived Winter Circuit',
    'Retired seasonal template.',
    'Conditioning',
    'intermediate',
    'Full Body',
    30,
    array['Dumbbells'],
    null,
    'archived',
    '2025-12-01T09:00:00Z'
  );

insert into public.routine_exercises (
  routine_id,
  exercise_id,
  sort_order,
  sets,
  reps,
  duration_seconds,
  rest_seconds,
  tempo,
  prescription_notes
)
values
  -- Upper Strength & Posture (4 ordered exercises)
  (
    '20000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    1,
    2,
    '6 / side',
    45,
    30,
    'Slow',
    'Move smoothly with each exhale before loading your pressing sets.'
  ),
  (
    '20000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000002',
    2,
    4,
    '8-10',
    null,
    90,
    '3-1-1-0',
    'Pause 1 second at the chest without bouncing.'
  ),
  (
    '20000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000003',
    3,
    4,
    '10-12',
    null,
    75,
    '2-1-1-1',
    'Control the eccentric all the way down.'
  ),
  (
    '20000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000004',
    4,
    3,
    '15',
    null,
    45,
    null,
    'Light band or cable weight; focus on clean scapular retraction.'
  ),

  -- Full-Body Foundation (4 ordered exercises)
  (
    '20000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000005',
    1,
    3,
    '10',
    null,
    90,
    '3-1-1-0',
    'Keep torso tall and pause briefly in the bottom.'
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000003',
    2,
    3,
    '10-12',
    null,
    60,
    '2-0-1-1',
    null
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000006',
    3,
    3,
    '8-10',
    null,
    90,
    '3-1-1-0',
    'Hinge until shins stay vertical and hamstrings load.'
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000007',
    4,
    null,
    null,
    45,
    45,
    null,
    'Timed core hold: press lower back gently into the mat.'
  ),

  -- Mobility & Core Reset (2 ordered exercises, exercising minimal/timed metadata)
  (
    '20000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000001',
    1,
    2,
    '8 / side',
    null,
    30,
    null,
    null
  ),
  (
    '20000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000007',
    2,
    null,
    null,
    60,
    null,
    null,
    null
  ),

  -- Draft routine exercise (must remain hidden under RLS & API)
  (
    '20000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000008',
    1,
    4,
    '5',
    null,
    120,
    null,
    'Internal coach draft only.'
  );
