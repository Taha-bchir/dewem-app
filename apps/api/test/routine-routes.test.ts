import { Hono } from 'hono';
import { requestId } from 'hono/request-id';
import { describe, expect, it, vi } from 'vitest';
import type { Profile, RoutineDetail, RoutineSummary } from '@dewem/validators';
import {
  toRoutineDetail,
  toRoutineSummary,
  type RoutineExerciseRow,
  type RoutineRow,
} from '../src/lib/routines';
import { createAuthorize } from '../src/middleware/authorize';
import { errorHandler, notFoundHandler } from '../src/middleware/error-handler';
import { createRoutineRoutes } from '../src/routes/routines';
import {
  NOW_S,
  fakeVerifier,
  profileFor,
  sessionFor,
  userA,
} from './auth-helpers';

const PUBLISHED_ROUTINE_ID = '20000000-0000-4000-8000-000000000001';
const DRAFT_ROUTINE_ID = '20000000-0000-4000-8000-000000000004';
const ARCHIVED_ROUTINE_ID = '20000000-0000-4000-8000-000000000005';

const tokenA = sessionFor(userA).accessToken;

const publishedSummary: RoutineSummary = {
  id: PUBLISHED_ROUTINE_ID,
  slug: 'upper-strength-posture',
  title: 'Upper Strength & Posture',
  summary: 'Balanced upper-body session.',
  goal: 'Strength & Hypertrophy',
  level: 'intermediate',
  focusArea: 'Upper Body',
  estimatedMinutes: 40,
  equipmentRequired: ['Bench', 'Dumbbells'],
  exerciseCount: 3,
  status: 'published',
  publishedAt: '2026-12-10T09:00:00.000Z',
};

const outOfOrderDetail: RoutineDetail = {
  ...publishedSummary,
  coachNote: 'Perform exercises strictly in listed order.',
  exercises: [
    {
      id: '30000000-0000-4000-8000-000000000003',
      exerciseId: '10000000-0000-4000-8000-000000000003',
      slug: 'chest-supported-row',
      name: 'Chest-Supported Row',
      summary: null,
      primaryMuscle: 'Lats',
      secondaryMuscles: ['Rhomboids'],
      equipment: 'dumbbells',
      difficulty: 'beginner',
      instructions: [],
      safetyNotes: null,
      sortOrder: 3,
      sets: 3,
      reps: '12',
      durationSeconds: null,
      restSeconds: 60,
      tempo: null,
      prescriptionNotes: null,
    },
    {
      id: '30000000-0000-4000-8000-000000000001',
      exerciseId: '10000000-0000-4000-8000-000000000001',
      slug: 'thoracic-rotation',
      name: 'Thoracic Rotation',
      summary: 'Warm-up prep drill.',
      primaryMuscle: 'Upper Back',
      secondaryMuscles: [],
      equipment: 'bodyweight',
      difficulty: 'beginner',
      instructions: [
        'Lie on your side with knees bent 90 degrees.',
        'Rotate top arm smoothly toward the floor.',
      ],
      safetyNotes: 'Keep stacked knees pinned together.',
      sortOrder: 1,
      sets: 2,
      reps: '6 / side',
      durationSeconds: 45,
      restSeconds: 30,
      tempo: 'Slow',
      prescriptionNotes: 'Move smoothly with each exhale.',
    },
    {
      id: '30000000-0000-4000-8000-000000000002',
      exerciseId: '10000000-0000-4000-8000-000000000002',
      slug: 'incline-dumbbell-press',
      name: 'Incline Dumbbell Press',
      summary: 'Upper chest press.',
      primaryMuscle: 'Chest',
      secondaryMuscles: ['Triceps'],
      equipment: 'dumbbells',
      difficulty: 'intermediate',
      instructions: ['Set bench to 30 degrees.', 'Press with 45-degree elbows.'],
      safetyNotes: null,
      sortOrder: 2,
      sets: 4,
      reps: '8-10',
      durationSeconds: null,
      restSeconds: 90,
      tempo: '3-1-1-0',
      prescriptionNotes: 'Pause 1 second at chest.',
    },
  ],
};

function createTestApp({
  profile = profileFor(userA),
  listed = [publishedSummary],
  detail = outOfOrderDetail as RoutineDetail | null,
}: {
  profile?: Profile | null;
  listed?: RoutineSummary[];
  detail?: RoutineDetail | null;
} = {}) {
  const logger = {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    fatal: vi.fn(),
    trace: vi.fn(),
    silent: vi.fn(),
    level: 'silent',
    child: () => logger,
  } as unknown as Parameters<typeof createRoutineRoutes>[0]['logger'];

  const authorize = createAuthorize({
    verifyAccessToken: fakeVerifier({
      [tokenA]: { ...userA, expiresAt: NOW_S + 3600 },
    }),
    readProfile: async () => profile,
    logger,
  });

  const listPublished = vi.fn(async () => listed);
  const getPublishedById = vi.fn(async ({ routineId }) => {
    if (routineId === PUBLISHED_ROUTINE_ID) return detail;
    return null;
  });

  const app = new Hono();
  app.use('*', requestId());
  app.onError(errorHandler);
  app.notFound(notFoundHandler);
  app.route(
    '/v1/routines',
    createRoutineRoutes({
      authorize,
      listPublished,
      getPublishedById,
      logger,
    }),
  );

  return { app, listPublished, getPublishedById };
}

describe('GET /v1/routines', () => {
  it('returns only published routines and filters out any non-published rows', async () => {
    const leakedDraft = {
      ...publishedSummary,
      id: DRAFT_ROUTINE_ID,
      slug: 'draft-leak',
      title: 'Draft Leak',
      status: 'draft',
    } as unknown as RoutineSummary;

    const leakedArchived = {
      ...publishedSummary,
      id: ARCHIVED_ROUTINE_ID,
      slug: 'archived-leak',
      title: 'Archived Leak',
      status: 'archived',
    } as unknown as RoutineSummary;

    const { app, listPublished } = createTestApp({
      listed: [publishedSummary, leakedDraft, leakedArchived],
    });

    const response = await app.request('/v1/routines?level=intermediate&q=upper', {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');

    const body = (await response.json()) as { routines: RoutineSummary[] };
    expect(body.routines).toHaveLength(1);
    expect(body.routines[0]?.id).toBe(PUBLISHED_ROUTINE_ID);
    expect(body.routines[0]?.status).toBe('published');
    expect(listPublished).toHaveBeenCalledWith({
      accessToken: tokenA,
      query: { level: 'intermediate', q: 'upper' },
    });
  });

  it('rejects unauthenticated requests with 401', async () => {
    const { app } = createTestApp();
    const response = await app.request('/v1/routines');
    expect(response.status).toBe(401);
  });

  it('rejects suspended profiles with 403', async () => {
    const { app } = createTestApp({
      profile: { ...profileFor(userA), status: 'suspended' },
    });
    const response = await app.request('/v1/routines', {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    expect(response.status).toBe(403);
  });

  it('validates list query filters and returns 422 on invalid difficulty', async () => {
    const { app } = createTestApp();
    const response = await app.request('/v1/routines?level=legendary', {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    expect(response.status).toBe(422);
  });
});

describe('GET /v1/routines/:routineId', () => {
  it('returns published routine details with exercises strictly ordered by sortOrder', async () => {
    const { app } = createTestApp();
    const response = await app.request(`/v1/routines/${PUBLISHED_ROUTINE_ID}`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');

    const body = (await response.json()) as { routine: RoutineDetail };
    expect(body.routine.id).toBe(PUBLISHED_ROUTINE_ID);
    expect(body.routine.status).toBe('published');
    expect(body.routine.coachNote).toBe(
      'Perform exercises strictly in listed order.',
    );

    expect(body.routine.exercises.map((item) => item.sortOrder)).toEqual([
      1, 2, 3,
    ]);
    expect(body.routine.exercises[0]?.name).toBe('Thoracic Rotation');
    expect(body.routine.exercises[0]?.instructions).toEqual([
      'Lie on your side with knees bent 90 degrees.',
      'Rotate top arm smoothly toward the floor.',
    ]);
    expect(body.routine.exercises[0]?.prescriptionNotes).toBe(
      'Move smoothly with each exhale.',
    );
    expect(body.routine.exercises[2]?.instructions).toEqual([]);
    expect(body.routine.exercises[2]?.safetyNotes).toBeNull();
  });

  it('returns 404 when routine is missing or unpublished', async () => {
    const { app } = createTestApp();
    const response = await app.request(`/v1/routines/${DRAFT_ROUTINE_ID}`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    expect(response.status).toBe(404);
  });

  it('returns 404 if store returns a non-published routine', async () => {
    const draftDetail = {
      ...outOfOrderDetail,
      status: 'draft',
    } as unknown as RoutineDetail;

    const { app } = createTestApp({ detail: draftDetail });
    const response = await app.request(`/v1/routines/${PUBLISHED_ROUTINE_ID}`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    expect(response.status).toBe(404);
  });

  it('returns 422 on malformed routineId parameter', async () => {
    const { app } = createTestApp();
    const response = await app.request('/v1/routines/not-a-uuid', {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    expect(response.status).toBe(422);
  });
});

describe('routine row mappers', () => {
  it('orders exercises by sort_order, omits draft exercises, and normalizes optional text', () => {
    const row: RoutineRow = {
      id: PUBLISHED_ROUTINE_ID,
      slug: 'upper-strength',
      title: 'Upper Strength',
      summary: 'Focused session',
      goal: 'Strength',
      level: 'intermediate',
      focus_area: 'Upper Body',
      estimated_minutes: 35,
      equipment_required: ['Dumbbells'],
      coach_note: '  ',
      status: 'published',
      published_at: '2026-12-10T09:00:00Z',
    };

    const steps: RoutineExerciseRow[] = [
      {
        id: '30000000-0000-4000-8000-000000000010',
        routine_id: PUBLISHED_ROUTINE_ID,
        exercise_id: '10000000-0000-4000-8000-000000000010',
        sort_order: 2,
        sets: 3,
        reps: '10',
        duration_seconds: null,
        rest_seconds: 60,
        tempo: ' ',
        prescription_notes: null,
        exercise: {
          id: '10000000-0000-4000-8000-000000000010',
          slug: 'push-up',
          name: 'Push-Up',
          summary: null,
          primary_muscle: 'Chest',
          secondary_muscles: ['Triceps'],
          equipment: 'bodyweight',
          difficulty: 'beginner',
          instructions: ['Hands under shoulders', ''],
          safety_notes: '   ',
          status: 'published',
        },
      },
      {
        id: '30000000-0000-4000-8000-000000000011',
        routine_id: PUBLISHED_ROUTINE_ID,
        exercise_id: '10000000-0000-4000-8000-000000000011',
        sort_order: 1,
        sets: null,
        reps: null,
        duration_seconds: 45,
        rest_seconds: 30,
        tempo: null,
        prescription_notes: 'Steady nasal breathing.',
        exercise: {
          id: '10000000-0000-4000-8000-000000000011',
          slug: 'plank-hold',
          name: 'Plank Hold',
          summary: 'Core brace',
          primary_muscle: 'Core',
          secondary_muscles: [],
          equipment: 'bodyweight',
          difficulty: 'beginner',
          instructions: ['Brace abs', 'Hold straight line'],
          safety_notes: 'Avoid sagging hips.',
          status: 'published',
        },
      },
      {
        id: '30000000-0000-4000-8000-000000000012',
        routine_id: PUBLISHED_ROUTINE_ID,
        exercise_id: '10000000-0000-4000-8000-000000000012',
        sort_order: 3,
        sets: 3,
        reps: '8',
        duration_seconds: null,
        rest_seconds: 90,
        tempo: null,
        prescription_notes: null,
        exercise: {
          id: '10000000-0000-4000-8000-000000000012',
          slug: 'draft-ex',
          name: 'Hidden Draft Exercise',
          summary: null,
          primary_muscle: 'Legs',
          secondary_muscles: [],
          equipment: 'barbell',
          difficulty: 'advanced',
          instructions: ['Should not appear'],
          safety_notes: null,
          status: 'draft',
        },
      },
    ];

    const summary = toRoutineSummary(row, 2);
    expect(summary.exerciseCount).toBe(2);
    expect(summary.status).toBe('published');

    const detail = toRoutineDetail(row, steps);
    expect(detail.coachNote).toBeNull();
    expect(detail.exercises.map((item) => item.slug)).toEqual([
      'plank-hold',
      'push-up',
    ]);
    expect(detail.exercises[1]?.instructions).toEqual(['Hands under shoulders']);
    expect(detail.exercises[1]?.safetyNotes).toBeNull();
    expect(detail.exercises[1]?.tempo).toBeNull();
  });
});
