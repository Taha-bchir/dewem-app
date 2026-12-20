-- Routine library filter: equipment, plus starter routines for development.
--
-- * public.routines.equipment: what a routine needs, from a fixed set. `none` means no
--   equipment. An empty array means the author has not said.
-- * A GIN index on the published rows, for library filters such as "only routines I can do
--   with what I own" (equipment <@ $1) or "routines that use dumbbells" (equipment @> $1).
-- * Seven published starter routines, so the library is not empty in development.
--   Re-running the seed is harmless: rows are matched on fixed ids and never overwritten.

-- ---------------------------------------------------------------------------
-- Equipment column
-- ---------------------------------------------------------------------------

alter table public.routines
  add column equipment text[] not null default '{}';

alter table public.routines
  add constraint routines_equipment_allowed
  check (
    equipment <@ array[
      'none', 'dumbbells', 'kettlebell', 'resistance_band',
      'barbell', 'pull_up_bar', 'bench', 'mat'
    ]::text[]
    -- `none` says no equipment is needed, so it cannot be combined with anything.
    and not ('none' = any (equipment) and cardinality(equipment) > 1)
  );

comment on column public.routines.equipment is
  'Equipment needed: none, dumbbells, kettlebell, resistance_band, barbell, pull_up_bar, bench, mat. Library filter attribute.';

create index routines_equipment_idx
  on public.routines using gin (equipment)
  where status = 'published';

-- Admins write equipment like the other routine fields.
grant insert (equipment) on public.routines to authenticated;
grant update (equipment) on public.routines to authenticated;

-- ---------------------------------------------------------------------------
-- Starter content (development)
-- ---------------------------------------------------------------------------

do $$
declare
  seed record;
begin
  for seed in
    select * from (values
      ('5eed0000-0000-4000-8000-000000000001'::uuid,
       'Bodyweight Fat-Burn Circuit',
       'A no-equipment circuit that keeps your heart rate up. Move from one exercise to the next with short rests.',
       'beginner'::public.training_level, 'weight_loss'::public.fitness_goal, 25,
       array['none'],
       '[
         {"name": "Jumping jacks", "sets": 3, "durationSeconds": 40, "restSeconds": 20},
         {"name": "Bodyweight squat", "sets": 3, "reps": 15, "restSeconds": 30},
         {"name": "Mountain climbers", "sets": 3, "durationSeconds": 30, "restSeconds": 30},
         {"name": "Incline push-up", "sets": 3, "reps": 10, "restSeconds": 30, "notes": "Hands on a sturdy chair or sofa."},
         {"name": "High knees", "sets": 3, "durationSeconds": 30, "restSeconds": 45}
       ]'::jsonb),
      ('5eed0000-0000-4000-8000-000000000002'::uuid,
       'Dumbbell Muscle Builder',
       'Upper-body hypertrophy session built around a pair of dumbbells and a bench.',
       'intermediate'::public.training_level, 'muscle_building'::public.fitness_goal, 50,
       array['dumbbells', 'bench'],
       '[
         {"name": "Dumbbell bench press", "sets": 4, "reps": 10, "restSeconds": 90},
         {"name": "One-arm dumbbell row", "sets": 4, "reps": 12, "restSeconds": 75},
         {"name": "Seated shoulder press", "sets": 3, "reps": 10, "restSeconds": 90},
         {"name": "Dumbbell curl", "sets": 3, "reps": 12, "restSeconds": 60},
         {"name": "Overhead triceps extension", "sets": 3, "reps": 12, "restSeconds": 60}
       ]'::jsonb),
      ('5eed0000-0000-4000-8000-000000000003'::uuid,
       'Barbell Strength Fundamentals',
       'Heavy compound lifts for lifters who already know the basic barbell technique.',
       'advanced'::public.training_level, 'strength'::public.fitness_goal, 70,
       array['barbell', 'bench'],
       '[
         {"name": "Back squat", "sets": 5, "reps": 5, "restSeconds": 180, "notes": "Work up to a heavy set of five."},
         {"name": "Bench press", "sets": 5, "reps": 5, "restSeconds": 180},
         {"name": "Barbell row", "sets": 4, "reps": 6, "restSeconds": 120},
         {"name": "Romanian deadlift", "sets": 3, "reps": 8, "restSeconds": 120}
       ]'::jsonb),
      ('5eed0000-0000-4000-8000-000000000004'::uuid,
       'Kettlebell Conditioning',
       'Swings, squats and carries with one kettlebell to build stamina.',
       'intermediate'::public.training_level, 'endurance'::public.fitness_goal, 30,
       array['kettlebell'],
       '[
         {"name": "Kettlebell swing", "sets": 5, "reps": 20, "restSeconds": 45},
         {"name": "Goblet squat", "sets": 4, "reps": 15, "restSeconds": 45},
         {"name": "Kettlebell clean and press", "sets": 3, "reps": 8, "restSeconds": 60, "notes": "Complete all reps on one side, then switch."},
         {"name": "Farmer carry", "sets": 3, "durationSeconds": 45, "restSeconds": 45}
       ]'::jsonb),
      ('5eed0000-0000-4000-8000-000000000005'::uuid,
       'Resistance Band Full Body',
       'A gentle full-body session with a resistance band, easy on the joints and easy to pack.',
       'beginner'::public.training_level, 'general_fitness'::public.fitness_goal, 35,
       array['resistance_band'],
       '[
         {"name": "Banded squat", "sets": 3, "reps": 12, "restSeconds": 45},
         {"name": "Banded row", "sets": 3, "reps": 12, "restSeconds": 45},
         {"name": "Banded chest press", "sets": 3, "reps": 12, "restSeconds": 45},
         {"name": "Banded glute bridge", "sets": 3, "reps": 15, "restSeconds": 30},
         {"name": "Banded pull-apart", "sets": 3, "reps": 15, "restSeconds": 30}
       ]'::jsonb),
      ('5eed0000-0000-4000-8000-000000000006'::uuid,
       'Morning Mobility Flow',
       'Fifteen minutes on a mat to loosen the hips, spine and shoulders before the day starts.',
       'beginner'::public.training_level, 'mobility'::public.fitness_goal, 15,
       array['mat'],
       '[
         {"name": "Cat-cow", "sets": 2, "reps": 10, "restSeconds": 15},
         {"name": "World''s greatest stretch", "sets": 2, "reps": 6, "restSeconds": 20, "notes": "Each side."},
         {"name": "90/90 hip switch", "sets": 2, "reps": 8, "restSeconds": 20},
         {"name": "Thread the needle", "sets": 2, "durationSeconds": 30, "restSeconds": 15},
         {"name": "Child''s pose", "sets": 1, "durationSeconds": 60}
       ]'::jsonb),
      ('5eed0000-0000-4000-8000-000000000007'::uuid,
       'Pull-Up Bar Upper Body',
       'Pulling and pushing volume for people who have a pull-up bar and want to grow stronger.',
       'advanced'::public.training_level, 'muscle_building'::public.fitness_goal, 40,
       array['pull_up_bar', 'mat'],
       '[
         {"name": "Pull-up", "sets": 5, "reps": 8, "restSeconds": 90},
         {"name": "Hanging knee raise", "sets": 4, "reps": 12, "restSeconds": 60},
         {"name": "Chin-up", "sets": 3, "reps": 6, "restSeconds": 90},
         {"name": "Push-up", "sets": 4, "reps": 20, "restSeconds": 60},
         {"name": "Dead hang", "sets": 3, "durationSeconds": 40, "restSeconds": 60}
       ]'::jsonb)
    ) as t (id, title, description, level, goal, duration_minutes, equipment, exercises)
  loop
    insert into public.routines (id, title, description, level, goal, duration_minutes, equipment, exercises)
    values (seed.id, seed.title, seed.description, seed.level, seed.goal, seed.duration_minutes,
            seed.equipment, seed.exercises)
    on conflict (id) do nothing;

    -- Inserts always start as drafts; publish only rows this run created.
    if found then
      update public.routines set status = 'published' where id = seed.id;
    end if;
  end loop;
end;
$$;
