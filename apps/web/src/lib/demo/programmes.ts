import type {
  PlannedExercise,
  Programme,
  ProgrammeDay,
  WorkoutLog,
  Localized,
} from './types';

const L = (en: string, fr: string): Localized => ({ en, fr });

const plan = (
  exerciseId: string,
  sets: number,
  reps: string,
  restSec: number,
  tempo = '2-0-1',
): PlannedExercise => ({
  exerciseId,
  sets,
  reps,
  restSec,
  tempo,
});

const day = (
  id: string,
  en: string,
  fr: string,
  exercises: PlannedExercise[] = [],
): ProgrammeDay => ({
  id,
  name: L(en, fr),
  isRest: exercises.length === 0,
  exercises,
});

const REST = (id: string): ProgrammeDay => day(id, 'Rest', 'Repos');

export const programmes: Programme[] = [
  {
    id: 'upper-lower-strength',
    name: L('Upper / Lower Strength', 'Haut / Bas Force'),
    description: L(
      'Four lifting sessions per week, alternating upper and lower body with heavier compound work and controlled accessories.',
      'Quatre séances par semaine en alternance haut et bas du corps, avec des polyarticulaires lourds et des accessoires contrôlés.',
    ),
    type: 'upper_lower',
    durationWeeks: 12,
    sessionsPerWeek: 4,
    difficulty: 'intermediate',
    coachId: 'sarah-benali',
    status: 'published',
    days: [
      day('upper-a', 'Upper A', 'Haut A', [
        plan('barbell-bench-press', 4, '5-6', 150, '3-0-1'),
        plan('one-arm-dumbbell-row', 3, '8-10', 90),
        plan('dumbbell-shoulder-press', 3, '8-10', 90),
        plan('dumbbell-curl', 2, '10-12', 60),
        plan('bench-dip', 2, '8-12', 60),
      ]),
      day('lower-a', 'Lower A', 'Bas A', [
        plan('back-squat', 4, '5', 180, '3-0-1'),
        plan('romanian-deadlift', 3, '8', 120),
        plan('reverse-lunge', 3, '10 / leg', 90),
        plan('standing-calf-raise', 3, '12-15', 60),
      ]),
      REST('rest-1'),
      day('upper-b', 'Upper B', 'Haut B', [
        plan('dumbbell-bench-press', 3, '8-10', 90),
        plan('lat-pulldown', 3, '8-12', 90),
        plan('lateral-raise', 3, '12-15', 60),
        plan('cable-fly', 2, '12-15', 60),
      ]),
      day('lower-b', 'Lower B', 'Bas B', [
        plan('goblet-squat', 3, '10-12', 90),
        plan('glute-bridge', 3, '10-12', 60),
        plan('plank', 3, '45 s', 45, 'isometric'),
      ]),
      REST('rest-2'),
      REST('rest-3'),
    ],
    versions: [
      {
        version: 2,
        publishedOn: '2026-11-03',
        note: L(
          'Added a second lower session and reduced shoulder volume.',
          'Ajout d’une deuxième séance bas et réduction du volume d’épaules.',
        ),
      },
      {
        version: 1,
        publishedOn: '2026-09-08',
        note: L(
          'Initial programme after onboarding.',
          'Programme initial après personnalisation.',
        ),
      },
    ],
  },
  {
    id: 'ppl-hypertrophy',
    name: L('Push Pull Legs Hypertrophy', 'Push Pull Legs Hypertrophie'),
    description: L(
      'Six sessions per week with higher volume for muscle growth.',
      'Six séances par semaine à volume élevé pour la prise de muscle.',
    ),
    type: 'ppl',
    durationWeeks: 8,
    sessionsPerWeek: 6,
    difficulty: 'advanced',
    coachId: 'sarah-benali',
    status: 'published',
    days: [
      day('push', 'Push', 'Push', [
        plan('barbell-bench-press', 4, '6-8', 120),
        plan('dumbbell-shoulder-press', 3, '8-10', 90),
        plan('lateral-raise', 3, '12-15', 60),
      ]),
      day('pull', 'Pull', 'Pull', [
        plan('pull-up', 4, '6-8', 120),
        plan('one-arm-dumbbell-row', 3, '10', 90),
        plan('dumbbell-curl', 3, '10-12', 60),
      ]),
      day('legs', 'Legs', 'Jambes', [
        plan('back-squat', 4, '6-8', 150),
        plan('romanian-deadlift', 3, '10', 90),
        plan('standing-calf-raise', 4, '12-15', 60),
      ]),
    ],
    versions: [
      {
        version: 1,
        publishedOn: '2026-07-01',
        note: L('Initial version.', 'Version initiale.'),
      },
    ],
  },
  {
    id: 'home-full-body',
    name: L('Home Full Body', 'Corps entier à la maison'),
    description: L(
      'Three short full-body sessions that need only dumbbells or bodyweight.',
      'Trois séances courtes du corps entier avec haltères ou poids du corps uniquement.',
    ),
    type: 'home',
    durationWeeks: 6,
    sessionsPerWeek: 3,
    difficulty: 'beginner',
    coachId: 'julien-moreau',
    status: 'published',
    days: [
      day('home-a', 'Full body A', 'Corps entier A', [
        plan('goblet-squat', 3, '10-12', 75),
        plan('push-up', 3, '6-10', 75),
        plan('one-arm-dumbbell-row', 3, '10', 75),
        plan('plank', 3, '30 s', 45, 'isometric'),
      ]),
      REST('home-rest-1'),
      day('home-b', 'Full body B', 'Corps entier B', [
        plan('glute-bridge', 3, '12', 60),
        plan('reverse-lunge', 3, '8 / leg', 75),
        plan('bench-dip', 3, '8-10', 75),
        plan('kettlebell-swing', 3, '12', 75),
      ]),
      REST('home-rest-2'),
      day('home-c', 'Full body C', 'Corps entier C', [
        plan('dumbbell-shoulder-press', 3, '10', 75),
        plan('romanian-deadlift', 3, '10', 75),
        plan('dumbbell-curl', 2, '12', 60),
      ]),
    ],
    versions: [
      {
        version: 1,
        publishedOn: '2026-06-22',
        note: L('Initial version.', 'Version initiale.'),
      },
    ],
  },
  {
    id: 'mobility-base',
    name: L('Mobility Foundations', 'Fondamentaux de mobilité'),
    description: L(
      'Gentle mobility and light strength to build confidence in movement.',
      'Mobilité douce et renforcement léger pour gagner en confiance dans le mouvement.',
    ),
    type: 'custom',
    durationWeeks: 4,
    sessionsPerWeek: 2,
    difficulty: 'beginner',
    coachId: 'chloe-laurent',
    status: 'published',
    days: [
      day('mob-a', 'Mobility A', 'Mobilité A', [
        plan('hip-mobility-90-90', 2, '45 s', 30, 'isometric'),
        plan('glute-bridge', 2, '10', 45),
        plan('plank', 2, '20 s', 30, 'isometric'),
      ]),
      REST('mob-rest'),
      day('mob-b', 'Mobility B', 'Mobilité B', [
        plan('goblet-squat', 2, '8', 60),
        plan('push-up', 2, '5-8', 60),
      ]),
    ],
    versions: [
      {
        version: 1,
        publishedOn: '2026-02-18',
        note: L('Initial version.', 'Version initiale.'),
      },
    ],
  },
];

export const programmeDraftFor = (coachId: string): Programme => ({
  id: 'draft-new',
  name: L('Untitled programme', 'Programme sans titre'),
  description: L('', ''),
  type: 'custom',
  durationWeeks: 6,
  sessionsPerWeek: 3,
  difficulty: 'beginner',
  coachId,
  status: 'draft',
  days: [],
  versions: [],
});

export function getProgramme(id: string): Programme | undefined {
  return programmes.find((programme) => programme.id === id);
}

const set = (reps: number, weightKg: number) => ({ reps, weightKg });

export const workoutLogs: WorkoutLog[] = [
  {
    id: 'wl-2026-12-09',
    memberId: 'lea-martin',
    dayName: L('Upper A', 'Haut A'),
    dayId: 'upper-a',
    date: '2026-12-09',
    status: 'planned',
    durationMin: 0,
    setsDone: 0,
    setsTotal: 17,
    exercisesDone: 0,
    volumeKg: 0,
    effort: null,
    programmeId: 'upper-lower-strength',
    exercises: [],
  },
  {
    id: 'wl-2026-12-07',
    memberId: 'lea-martin',
    dayName: L('Lower B', 'Bas B'),
    dayId: 'lower-b',
    date: '2026-12-07',
    status: 'completed',
    durationMin: 58,
    setsDone: 9,
    setsTotal: 9,
    exercisesDone: 3,
    volumeKg: 1980,
    effort: 7,
    programmeId: 'upper-lower-strength',
    exercises: [
      {
        exerciseId: 'goblet-squat',
        sets: [set(12, 20), set(12, 20), set(10, 22)],
      },
      {
        exerciseId: 'glute-bridge',
        sets: [set(12, 40), set(12, 40), set(12, 40)],
      },
      { exerciseId: 'plank', sets: [set(45, 0), set(45, 0), set(40, 0)] },
    ],
  },
  {
    id: 'wl-2026-12-05',
    memberId: 'lea-martin',
    dayName: L('Upper B', 'Haut B'),
    dayId: 'upper-b',
    date: '2026-12-05',
    status: 'completed',
    durationMin: 52,
    setsDone: 11,
    setsTotal: 11,
    exercisesDone: 4,
    volumeKg: 3260,
    effort: 8,
    programmeId: 'upper-lower-strength',
    exercises: [
      {
        exerciseId: 'dumbbell-bench-press',
        sets: [set(10, 24), set(9, 24), set(8, 24)],
      },
      {
        exerciseId: 'lat-pulldown',
        sets: [set(10, 52), set(10, 52), set(8, 55)],
      },
    ],
  },
  {
    id: 'wl-2026-12-03',
    memberId: 'lea-martin',
    dayName: L('Lower A', 'Bas A'),
    dayId: 'lower-a',
    date: '2026-12-03',
    status: 'completed',
    durationMin: 66,
    setsDone: 13,
    setsTotal: 13,
    exercisesDone: 4,
    volumeKg: 5240,
    effort: 8,
    programmeId: 'upper-lower-strength',
    exercises: [
      {
        exerciseId: 'back-squat',
        sets: [set(5, 80), set(5, 80), set(5, 80), set(5, 82.5)],
      },
    ],
  },
  {
    id: 'wl-2026-12-01',
    memberId: 'lea-martin',
    dayName: L('Upper A', 'Haut A'),
    dayId: 'upper-a',
    date: '2026-12-01',
    status: 'partial',
    durationMin: 41,
    setsDone: 8,
    setsTotal: 17,
    exercisesDone: 2,
    volumeKg: 1640,
    effort: 6,
    programmeId: 'upper-lower-strength',
    exercises: [
      { exerciseId: 'barbell-bench-press', sets: [set(6, 60), set(6, 62.5)] },
    ],
  },
  {
    id: 'wl-2026-11-28',
    memberId: 'lea-martin',
    dayName: L('Lower B', 'Bas B'),
    dayId: 'lower-b',
    date: '2026-11-28',
    status: 'skipped',
    durationMin: 0,
    setsDone: 0,
    setsTotal: 9,
    exercisesDone: 0,
    volumeKg: 0,
    effort: null,
    programmeId: 'upper-lower-strength',
    exercises: [],
  },
  {
    id: 'wl-2026-11-26',
    memberId: 'lea-martin',
    dayName: L('Upper B', 'Haut B'),
    dayId: 'upper-b',
    date: '2026-11-26',
    status: 'completed',
    durationMin: 55,
    setsDone: 11,
    setsTotal: 11,
    exercisesDone: 4,
    volumeKg: 3010,
    effort: 7,
    programmeId: 'upper-lower-strength',
    exercises: [
      {
        exerciseId: 'lat-pulldown',
        sets: [set(10, 50), set(10, 50), set(9, 52)],
      },
    ],
  },
];

export function getWorkoutLog(id: string): WorkoutLog | undefined {
  return workoutLogs.find((log) => log.id === id);
}
