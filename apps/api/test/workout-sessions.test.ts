import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PostgrestError } from '@supabase/supabase-js';
import { AppError } from '@dewem/utils';
import {
  workoutSessionListSchema,
  workoutSessionSchema,
} from '@dewem/validators';
import { bearer, createSprint2TestApp, json, tokens } from './sprint2-helpers';
import { userA, userB } from './auth-helpers';

// ---------------------------------------------------------------------------
// Store, against a fake Supabase client that records every call
// ---------------------------------------------------------------------------

type Result = { data: unknown; error: unknown };
type Call = [method: string, ...args: unknown[]];
let calls: Call[] = [];
/** Per table: one result for every query, or a queue consumed one query at a time. */
let resultsFor: Record<string, Result | Result[]> = {};
let rpcResults: Record<string, Result> = {};
const empty: Result = { data: null, error: null };

function builder(table: string) {
  calls.push(['from', table]);
  const result = () => {
    const configured = resultsFor[table] ?? empty;
    return Array.isArray(configured)
      ? (configured.shift() ?? empty)
      : configured;
  };
  const chain: Record<string, unknown> = {};
  for (const method of ['select', 'eq', 'order', 'range'] as const) {
    chain[method] = (...args: unknown[]) => {
      calls.push([method, ...args]);
      return chain;
    };
  }
  chain.maybeSingle = () => Promise.resolve(result());
  chain.then = (resolve: (value: Result) => unknown) => resolve(result());
  return chain;
}

vi.mock('@supabase/server/core', () => ({
  createContextClient: () => ({
    from: (table: string) => builder(table),
    rpc: (name: string, args: unknown) => {
      calls.push(['rpc', name, args]);
      return Promise.resolve(rpcResults[name] ?? empty);
    },
  }),
}));

const { createSupabaseWorkoutSessionStore } =
  await import('../src/stores/workout-sessions');

const config = {
  url: 'https://project.supabase.co',
  publishableKey: 'sb_publishable_test',
};
const scope = { accessToken: 'user-token', userId: userA.id };
const routineId = '00000000-0000-4000-8000-0000000000a1';
const sessionId = '00000000-0000-4000-8000-0000000000b1';
const pgError = (code: string, message = 'nope') =>
  ({ code, message, details: '', hint: '' }) as unknown as PostgrestError;

const sessionRow = (overrides: Record<string, unknown> = {}) => ({
  id: sessionId,
  user_id: userA.id,
  routine_id: routineId,
  routine_title: 'Strength',
  exercises: [
    { name: 'Squat', sets: 3, reps: 5 },
    { name: 'Plank', sets: 2, durationSeconds: 30, notes: 'Hold' },
  ],
  status: 'in_progress',
  started_at: '2026-12-20T10:00:00+00:00',
  completed_at: null,
  abandoned_at: null,
  updated_at: '2026-12-20T10:05:00+00:00',
  workout_session_exercises: [
    // Out of order on purpose: the store follows the snapshot, not the row order.
    { position: 2, target_sets: 2, completed_sets: 0, completed_at: null },
    {
      position: 1,
      target_sets: 3,
      completed_sets: 3,
      completed_at: '2026-12-20T10:04:00+00:00',
    },
  ],
  ...overrides,
});

beforeEach(() => {
  calls = [];
  resultsFor = {};
  rpcResults = {};
});

describe('workout session store', () => {
  const store = () => createSupabaseWorkoutSessionStore(config);

  it('starts a session through the database function and reads it back in order', async () => {
    resultsFor.workout_sessions = [
      { data: null, error: null },
      { data: sessionRow(), error: null },
    ];
    rpcResults.start_workout_session = {
      data: { id: sessionId },
      error: null,
    };

    const started = await store().start({ ...scope, routineId });

    expect(calls).toContainEqual([
      'rpc',
      'start_workout_session',
      { target_routine_id: routineId },
    ]);
    expect(started?.created).toBe(true);
    expect(started?.session).toEqual({
      id: sessionId,
      routineId,
      routineTitle: 'Strength',
      status: 'in_progress',
      startedAt: '2026-12-20T10:00:00.000Z',
      completedAt: null,
      abandonedAt: null,
      updatedAt: '2026-12-20T10:05:00.000Z',
      exercises: [
        {
          position: 1,
          name: 'Squat',
          sets: 3,
          reps: 5,
          completedSets: 3,
          completedAt: '2026-12-20T10:04:00.000Z',
        },
        {
          position: 2,
          name: 'Plank',
          sets: 2,
          durationSeconds: 30,
          notes: 'Hold',
          completedSets: 0,
          completedAt: null,
        },
      ],
    });
    expect(workoutSessionSchema.safeParse(started?.session).success).toBe(true);
    // Reads are explicitly scoped to the caller and ordered by position.
    expect(calls).toContainEqual(['eq', 'user_id', userA.id]);
    expect(calls).toContainEqual([
      'order',
      'position',
      { referencedTable: 'workout_session_exercises', ascending: true },
    ]);
  });

  it('returns the session already in progress instead of starting another', async () => {
    resultsFor.workout_sessions = [
      { data: { id: sessionId }, error: null },
      { data: sessionRow(), error: null },
    ];

    const started = await store().start({ ...scope, routineId });

    expect(started?.created).toBe(false);
    expect(started?.session.id).toBe(sessionId);
    expect(calls.some(([method]) => method === 'rpc')).toBe(false);
  });

  it('answers the winner of a concurrent start', async () => {
    resultsFor.workout_sessions = [
      { data: null, error: null },
      { data: { id: sessionId }, error: null },
      { data: sessionRow(), error: null },
    ];
    rpcResults.start_workout_session = {
      data: null,
      error: pgError('23505'),
    };

    const started = await store().start({ ...scope, routineId });

    expect(started?.created).toBe(false);
    expect(started?.session.id).toBe(sessionId);
  });

  it('reports a routine that is missing or unpublished', async () => {
    rpcResults.start_workout_session = {
      data: null,
      error: pgError('P0002'),
    };
    await expect(store().start({ ...scope, routineId })).resolves.toBeNull();
  });

  it('records progress through the function and returns the session', async () => {
    resultsFor.workout_sessions = { data: sessionRow(), error: null };

    const session = await store().recordProgress({
      ...scope,
      id: sessionId,
      position: 1,
      completedSets: 3,
    });

    expect(calls).toContainEqual([
      'rpc',
      'record_workout_progress',
      { target_session_id: sessionId, exercise_position: 1, sets_done: 3 },
    ]);
    expect(session?.exercises[0]?.completedSets).toBe(3);
  });

  it('maps progress errors', async () => {
    const input = { ...scope, id: sessionId, position: 1, completedSets: 9 };

    rpcResults.record_workout_progress = {
      data: null,
      error: pgError('P0002'),
    };
    await expect(store().recordProgress(input)).resolves.toBeNull();

    rpcResults.record_workout_progress = {
      data: null,
      error: pgError('55000', 'workout session is already completed'),
    };
    await expect(store().recordProgress(input)).rejects.toMatchObject({
      code: 'CONFLICT',
    });

    rpcResults.record_workout_progress = {
      data: null,
      error: pgError('22023', 'completed sets must be between 0 and 3'),
    };
    await expect(store().recordProgress(input)).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      fields: [
        {
          field: 'completedSets',
          message: 'completed sets must be between 0 and 3',
        },
      ],
    });
  });

  it('completes through the function and reads the completed session', async () => {
    resultsFor.workout_sessions = {
      data: sessionRow({
        status: 'completed',
        completed_at: '2026-12-20T10:30:00+00:00',
      }),
      error: null,
    };

    const session = await store().complete({ ...scope, id: sessionId });

    expect(calls).toContainEqual([
      'rpc',
      'complete_workout_session',
      { target_session_id: sessionId },
    ]);
    expect(session?.status).toBe('completed');
    expect(session?.completedAt).toBe('2026-12-20T10:30:00.000Z');
  });

  it('never reports a completion when the save fails', async () => {
    for (const code of ['XX000', '55000', '57014']) {
      calls = [];
      rpcResults.complete_workout_session = {
        data: null,
        error: pgError(code, 'all exercises must be completed first'),
      };

      await expect(
        store().complete({ ...scope, id: sessionId }),
      ).rejects.toBeInstanceOf(AppError);
      // It does not even read the session back, so nothing can look completed.
      expect(calls.some(([method]) => method === 'from')).toBe(false);
    }
  });

  it('explains why a session cannot be completed', async () => {
    rpcResults.complete_workout_session = {
      data: null,
      error: pgError('55000', 'all exercises must be completed first'),
    };
    await expect(
      store().complete({ ...scope, id: sessionId }),
    ).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'Finish every exercise before completing the workout.',
    });

    rpcResults.complete_workout_session = {
      data: null,
      error: pgError('55000', 'workout session is already abandoned'),
    };
    await expect(
      store().complete({ ...scope, id: sessionId }),
    ).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'This workout has already ended.',
    });

    rpcResults.complete_workout_session = {
      data: null,
      error: pgError('P0002'),
    };
    await expect(
      store().complete({ ...scope, id: sessionId }),
    ).resolves.toBeNull();
  });

  it('abandons through the function', async () => {
    resultsFor.workout_sessions = {
      data: sessionRow({
        status: 'abandoned',
        abandoned_at: '2026-12-20T10:20:00+00:00',
      }),
      error: null,
    };

    const session = await store().abandon({ ...scope, id: sessionId });

    expect(calls).toContainEqual([
      'rpc',
      'abandon_workout_session',
      { target_session_id: sessionId },
    ]);
    expect(session?.status).toBe('abandoned');
    expect(session?.completedAt).toBeNull();
  });

  it('reads only the caller’s own session', async () => {
    await expect(store().get({ ...scope, id: sessionId })).resolves.toBeNull();

    expect(calls).toContainEqual(['eq', 'id', sessionId]);
    expect(calls).toContainEqual(['eq', 'user_id', userA.id]);
  });

  it('lists the caller’s sessions of a status, newest first, as summaries', async () => {
    resultsFor.workout_sessions = {
      data: [
        sessionRow({
          status: 'completed',
          completed_at: '2026-12-20T10:30:00+00:00',
        }),
      ],
      error: null,
    };

    const { sessions, total } = await store().list({
      ...scope,
      status: 'completed',
      page: { limit: 20, offset: 0 },
    });

    expect(calls).toContainEqual(['eq', 'user_id', userA.id]);
    expect(calls).toContainEqual(['eq', 'status', 'completed']);
    expect(calls).toContainEqual(['order', 'started_at', { ascending: false }]);
    expect(calls).toContainEqual(['range', 0, 19]);
    expect(total).toBe(1);
    expect(sessions).toEqual([
      {
        id: sessionId,
        routineId,
        routineTitle: 'Strength',
        status: 'completed',
        startedAt: '2026-12-20T10:00:00.000Z',
        completedAt: '2026-12-20T10:30:00.000Z',
        abandonedAt: null,
        updatedAt: '2026-12-20T10:05:00.000Z',
        exerciseCount: 2,
        completedExerciseCount: 1,
      },
    ]);
    expect(
      workoutSessionListSchema.safeParse({
        sessions,
        page: { total, limit: 20, offset: 0 },
      }).success,
    ).toBe(true);
  });

  it('lists every status when none is given', async () => {
    await store().list({ ...scope, page: { limit: 5, offset: 10 } });

    expect(calls.some(([m, column]) => m === 'eq' && column === 'status')).toBe(
      false,
    );
    expect(calls).toContainEqual(['range', 10, 14]);
  });
});

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

type TestApp = ReturnType<typeof createSprint2TestApp>;

const draft = {
  title: 'Full-body strength',
  description: 'Three compound lifts.',
  level: 'beginner',
  goal: 'strength',
  durationMinutes: 45,
  exercises: [
    { name: 'Goblet squat', sets: 3, reps: 10 },
    { name: 'Plank', sets: 2, durationSeconds: 30 },
  ],
};

async function createRoutine({ app }: TestApp, publish = true) {
  const created = await app.request(
    '/v1/admin/routines',
    json(tokens.admin, 'POST', draft),
  );
  const { id } = (await created.json()) as { id: string };
  if (publish) {
    await app.request(
      `/v1/admin/routines/${id}/publish`,
      bearer(tokens.admin, { method: 'POST' }),
    );
  }
  return id;
}

type SessionBody = {
  id: string;
  status: string;
  completedAt: string | null;
  abandonedAt: string | null;
  exercises: {
    position: number;
    name: string;
    completedSets: number;
    completedAt: string | null;
  }[];
};

const start = (t: TestApp, id: string, token = tokens.member) =>
  t.app.request('/v1/workout-sessions', json(token, 'POST', { routineId: id }));
const startedId = async (t: TestApp, id: string, token = tokens.member) =>
  ((await (await start(t, id, token)).json()) as SessionBody).id;
const read = async (t: TestApp, id: string, token = tokens.member) => {
  const response = await t.app.request(
    `/v1/workout-sessions/${id}`,
    bearer(token),
  );
  return { response, body: (await response.json()) as SessionBody };
};
const progress = (
  t: TestApp,
  id: string,
  position: number | string,
  completedSets: unknown,
  token = tokens.member,
) =>
  t.app.request(
    `/v1/workout-sessions/${id}/exercises/${position}`,
    json(token, 'PATCH', { completedSets }),
  );
const act = (
  t: TestApp,
  id: string,
  action: 'complete' | 'abandon',
  token = tokens.member,
) =>
  t.app.request(
    `/v1/workout-sessions/${id}/${action}`,
    bearer(token, { method: 'POST' }),
  );
const history = async (t: TestApp, query = '', token = tokens.member) => {
  const response = await t.app.request(
    `/v1/me/workout-sessions${query}`,
    bearer(token),
  );
  const body = (await response.json()) as {
    sessions: { id: string; status: string }[];
    page: { total: number; limit: number; offset: number };
  };
  return { response, body, ids: body.sessions?.map((s) => s.id) };
};

/** Starts a session of a fresh published routine and finishes every exercise. */
async function startFinished(t: TestApp, token = tokens.member) {
  const routine = await createRoutine(t);
  const id = await startedId(t, routine, token);
  await progress(t, id, 1, 3, token);
  await progress(t, id, 2, 2, token);
  return { routineId: routine, id };
}

describe('workout session routes', () => {
  it('starts a session from a published routine with its exercises in order', async () => {
    const t = createSprint2TestApp();
    const routine = await createRoutine(t);

    const response = await start(t, routine);

    expect(response.status).toBe(201);
    const body = (await response.json()) as SessionBody;
    expect(workoutSessionSchema.safeParse(body).success).toBe(true);
    expect(body).toMatchObject({
      routineId: routine,
      routineTitle: draft.title,
      status: 'in_progress',
      completedAt: null,
      abandonedAt: null,
    });
    expect(body.exercises).toMatchObject([
      { position: 1, name: 'Goblet squat', sets: 3, completedSets: 0 },
      { position: 2, name: 'Plank', sets: 2, completedSets: 0 },
    ]);
    expect(t.workoutSessions.store.start).toHaveBeenCalledWith(
      expect.objectContaining({ userId: userA.id, routineId: routine }),
    );
  });

  it('returns the session already in progress for the routine', async () => {
    const t = createSprint2TestApp();
    const routine = await createRoutine(t);
    const firstId = await startedId(t, routine);

    const again = await start(t, routine);

    expect(again.status).toBe(200);
    expect(((await again.json()) as SessionBody).id).toBe(firstId);
    expect((await history(t, '?status=all')).ids).toEqual([firstId]);

    // Another account gets its own session for the same routine.
    const other = await start(t, routine, tokens.other);
    expect(other.status).toBe(201);
    expect(((await other.json()) as SessionBody).id).not.toBe(firstId);
  });

  it('answers 404 for a draft, unknown or unusable routine', async () => {
    const t = createSprint2TestApp();
    const draftId = await createRoutine(t, false);

    for (const id of [draftId, '00000000-0000-4000-8000-00000000ffff']) {
      expect((await start(t, id)).status, id).toBe(404);
    }
    expect((await history(t, '?status=all')).ids).toEqual([]);
  });

  it('refuses a start request that is not valid', async () => {
    const t = createSprint2TestApp();
    const routine = await createRoutine(t);

    for (const body of [
      {},
      { routineId: 'nope' },
      { routineId: routine, userId: 'x' },
    ]) {
      const response = await t.app.request(
        '/v1/workout-sessions',
        json(tokens.member, 'POST', body),
      );
      expect(response.status, JSON.stringify(body)).toBe(422);
      const error = (await response.json()) as {
        error: { code: string; fields?: unknown[] };
      };
      expect(error.error.code).toBe('VALIDATION_FAILED');
      expect(error.error.fields?.length).toBeGreaterThan(0);
    }
    expect(t.workoutSessions.store.start).not.toHaveBeenCalled();
  });

  it('records progress per exercise and keeps the routine order', async () => {
    const t = createSprint2TestApp();
    const id = await startedId(t, await createRoutine(t));

    const first = await progress(t, id, 1, 2);
    expect(first.status).toBe(200);
    expect(((await first.json()) as SessionBody).exercises).toMatchObject([
      { position: 1, completedSets: 2, completedAt: null },
      { position: 2, completedSets: 0, completedAt: null },
    ]);

    const full = await progress(t, id, 1, 3);
    const body = (await full.json()) as SessionBody;
    expect(body.exercises[0]?.completedAt).not.toBeNull();

    // Lowering the count reopens the exercise.
    await progress(t, id, 1, 1);
    const stored = (await read(t, id)).body;
    expect(stored.exercises[0]).toMatchObject({
      completedSets: 1,
      completedAt: null,
    });
    expect(stored.exercises.map((e) => e.position)).toEqual([1, 2]);
  });

  it('refuses invalid progress with the validation error shape', async () => {
    const t = createSprint2TestApp();
    const id = await startedId(t, await createRoutine(t));

    for (const completedSets of [-1, 1.5, '2', null, 21]) {
      const response = await progress(t, id, 1, completedSets);
      expect(response.status, String(completedSets)).toBe(422);
      const body = (await response.json()) as {
        error: { code: string; fields: { field: string }[] };
      };
      expect(body.error.code).toBe('VALIDATION_FAILED');
      expect(body.error.fields[0]?.field).toBe('completedSets');
    }

    // More than this exercise's sets is refused by the session itself.
    const tooMany = await progress(t, id, 2, 3);
    expect(tooMany.status).toBe(422);
    expect(
      ((await tooMany.json()) as { error: { code: string } }).error.code,
    ).toBe('VALIDATION_FAILED');

    // Unknown fields and non-JSON bodies are refused as well.
    const extra = await t.app.request(
      `/v1/workout-sessions/${id}/exercises/1`,
      json(tokens.member, 'PATCH', { completedSets: 1, userId: userB.id }),
    );
    expect(extra.status).toBe(422);
    const notJson = await t.app.request(
      `/v1/workout-sessions/${id}/exercises/1`,
      bearer(tokens.member, { method: 'PATCH', body: 'completedSets=1' }),
    );
    expect(notJson.status).toBe(400);

    expect((await read(t, id)).body.exercises[0]?.completedSets).toBe(0);
  });

  it('answers 404 for an exercise that does not exist', async () => {
    const t = createSprint2TestApp();
    const id = await startedId(t, await createRoutine(t));

    for (const position of [0, 3, 99, 'abc', '-1', '1.5']) {
      const response = await progress(t, id, position, 1);
      expect(response.status, String(position)).toBe(404);
    }
  });

  it('completes a session once every exercise is done', async () => {
    const t = createSprint2TestApp();
    const { id } = await startFinished(t);

    const response = await act(t, id, 'complete');

    expect(response.status).toBe(200);
    const body = (await response.json()) as SessionBody;
    expect(body.status).toBe('completed');
    expect(body.completedAt).not.toBeNull();
    expect(body.abandonedAt).toBeNull();
    expect((await history(t)).ids).toEqual([id]);
    expect((await read(t, id)).body.status).toBe('completed');
  });

  it('refuses to complete an unfinished session and leaves it in progress', async () => {
    const t = createSprint2TestApp();
    const id = await startedId(t, await createRoutine(t));
    await progress(t, id, 1, 3);

    const response = await act(t, id, 'complete');

    expect(response.status).toBe(409);
    const stored = (await read(t, id)).body;
    expect(stored.status).toBe('in_progress');
    expect(stored.completedAt).toBeNull();
    expect((await history(t)).ids).toEqual([]);
  });

  it('does not record a completion when the save fails', async () => {
    const t = createSprint2TestApp();
    const { id } = await startFinished(t);
    vi.mocked(t.workoutSessions.store.complete).mockRejectedValueOnce(
      new AppError('INTERNAL_ERROR'),
    );

    const failed = await act(t, id, 'complete');

    expect(failed.status).toBe(500);
    const stored = (await read(t, id)).body;
    expect(stored.status).toBe('in_progress');
    expect(stored.completedAt).toBeNull();
    expect((await history(t)).ids).toEqual([]);
    expect((await history(t, '?status=in_progress')).ids).toEqual([id]);
  });

  it('keeps ended sessions immutable', async () => {
    const t = createSprint2TestApp();
    const finished = await startFinished(t);
    await act(t, finished.id, 'complete');
    const abandonedId = await startedId(t, await createRoutine(t));
    await act(t, abandonedId, 'abandon');

    for (const id of [finished.id, abandonedId]) {
      expect((await progress(t, id, 1, 0)).status, id).toBe(409);
      expect((await act(t, id, 'complete')).status, id).toBe(409);
      expect((await act(t, id, 'abandon')).status, id).toBe(409);
    }
    const stored = (await read(t, finished.id)).body;
    expect(stored.status).toBe('completed');
    expect(stored.exercises.map((e) => e.completedSets)).toEqual([3, 2]);
    expect((await read(t, abandonedId)).body.status).toBe('abandoned');
  });

  it('abandons a session that is not recorded as a completed workout', async () => {
    const t = createSprint2TestApp();
    const { id } = await startFinished(t);

    const response = await act(t, id, 'abandon');

    expect(response.status).toBe(200);
    const body = (await response.json()) as SessionBody;
    expect(body.status).toBe('abandoned');
    expect(body.abandonedAt).not.toBeNull();
    expect(body.completedAt).toBeNull();
    // Even with every exercise done, it never shows up as completed.
    expect((await history(t)).ids).toEqual([]);
    expect((await history(t, '?status=abandoned')).ids).toEqual([id]);
  });

  it('starts a routine again once its session has ended', async () => {
    const t = createSprint2TestApp();
    const { routineId: routine, id } = await startFinished(t);
    await act(t, id, 'complete');

    const again = await start(t, routine);

    expect(again.status).toBe(201);
    expect(((await again.json()) as SessionBody).id).not.toBe(id);
  });

  it('keeps a session’s exercises when the routine changes later', async () => {
    const t = createSprint2TestApp();
    const routine = await createRoutine(t);
    const id = await startedId(t, routine);

    await t.app.request(
      `/v1/admin/routines/${routine}`,
      json(tokens.admin, 'PATCH', {
        title: 'Renamed',
        exercises: [{ name: 'Deadlift', sets: 5, reps: 3 }],
      }),
    );

    const { body } = await read(t, id);
    expect(body.exercises.map((e) => e.name)).toEqual([
      'Goblet squat',
      'Plank',
    ]);
  });

  it('lists history newest first, completed by default, with filters and paging', async () => {
    const t = createSprint2TestApp();
    const first = await startFinished(t);
    await act(t, first.id, 'complete');
    const second = await startFinished(t);
    await act(t, second.id, 'complete');
    const abandonedId = await startedId(t, await createRoutine(t));
    await act(t, abandonedId, 'abandon');
    const openId = await startedId(t, await createRoutine(t));

    const completed = await history(t);
    expect(completed.response.status).toBe(200);
    expect(completed.ids).toEqual([second.id, first.id]);
    expect(completed.body.page).toEqual({ total: 2, limit: 20, offset: 0 });
    expect(workoutSessionListSchema.safeParse(completed.body).success).toBe(
      true,
    );
    expect(completed.body.sessions[0]).toMatchObject({
      exerciseCount: 2,
      completedExerciseCount: 2,
    });
    expect(completed.body.sessions[0]).not.toHaveProperty('exercises');

    expect((await history(t, '?status=all')).ids).toEqual([
      openId,
      abandonedId,
      second.id,
      first.id,
    ]);
    expect((await history(t, '?status=abandoned')).ids).toEqual([abandonedId]);
    expect((await history(t, '?status=in_progress')).ids).toEqual([openId]);
    const page = await history(t, '?limit=1&offset=1');
    expect(page.ids).toEqual([first.id]);
    expect(page.body.page).toEqual({ total: 2, limit: 1, offset: 1 });
  });

  it('refuses an invalid history query', async () => {
    const t = createSprint2TestApp();

    for (const query of [
      '?status=done',
      '?limit=0',
      '?limit=51',
      '?offset=-1',
      '?userId=x',
    ]) {
      const { response, body } = await history(t, query);
      expect(response.status, query).toBe(422);
      expect((body as unknown as { error: { code: string } }).error.code).toBe(
        'VALIDATION_FAILED',
      );
    }
    expect(t.workoutSessions.store.list).not.toHaveBeenCalled();
  });

  it('keeps each account’s sessions separate', async () => {
    const t = createSprint2TestApp();
    const { id } = await startFinished(t);

    // Another account sees nothing, and cannot change anything: 404, not 403.
    expect((await read(t, id, tokens.other)).response.status).toBe(404);
    expect((await progress(t, id, 1, 0, tokens.other)).status).toBe(404);
    expect((await act(t, id, 'complete', tokens.other)).status).toBe(404);
    expect((await act(t, id, 'abandon', tokens.other)).status).toBe(404);
    expect((await history(t, '?status=all', tokens.other)).ids).toEqual([]);

    const stored = (await read(t, id)).body;
    expect(stored.status).toBe('in_progress');
    expect(stored.exercises.map((e) => e.completedSets)).toEqual([3, 2]);
    expect((await history(t, '?status=all')).ids).toEqual([id]);
  });

  it('takes the user from the session, never from the request', async () => {
    const t = createSprint2TestApp();
    const routine = await createRoutine(t);

    await t.app.request(
      `/v1/workout-sessions?userId=${userB.id}`,
      json(tokens.member, 'POST', { routineId: routine }),
    );
    await t.app.request(
      `/v1/me/workout-sessions?status=all`,
      bearer(tokens.member, { headers: { 'X-User-Id': userB.id } }),
    );

    expect(t.workoutSessions.store.start).toHaveBeenCalledWith(
      expect.objectContaining({ userId: userA.id }),
    );
    expect(t.workoutSessions.store.list).toHaveBeenCalledWith(
      expect.objectContaining({ userId: userA.id }),
    );
    expect((await history(t, '?status=all', tokens.other)).ids).toEqual([]);
  });

  it('answers 404 for a malformed session id', async () => {
    const t = createSprint2TestApp();

    for (const id of ['not-a-uuid', '123']) {
      expect((await read(t, id)).response.status, id).toBe(404);
      expect((await act(t, id, 'complete')).status, id).toBe(404);
      expect((await progress(t, id, 1, 1)).status, id).toBe(404);
    }
    expect(t.workoutSessions.store.get).not.toHaveBeenCalled();
    expect(t.workoutSessions.store.complete).not.toHaveBeenCalled();
  });

  it('requires a signed-in user', async () => {
    const t = createSprint2TestApp();
    const id = '00000000-0000-4000-8000-0000000000b1';

    const requests: [string, string][] = [
      ['POST', '/v1/workout-sessions'],
      ['GET', `/v1/workout-sessions/${id}`],
      ['PATCH', `/v1/workout-sessions/${id}/exercises/1`],
      ['POST', `/v1/workout-sessions/${id}/complete`],
      ['POST', `/v1/workout-sessions/${id}/abandon`],
      ['GET', '/v1/me/workout-sessions'],
    ];
    for (const [method, path] of requests) {
      const response = await t.app.request(path, { method });
      expect(response.status, `${method} ${path}`).toBe(401);
    }
    for (const fn of Object.values(t.workoutSessions.store)) {
      expect(fn).not.toHaveBeenCalled();
    }
  });
});
