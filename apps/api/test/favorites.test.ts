import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PostgrestError } from '@supabase/supabase-js';
import { AppError } from '@dewem/utils';
import { favoriteRoutinesSchema } from '@dewem/validators';
import { bearer, createSprint2TestApp, json, tokens } from './sprint2-helpers';
import { userA, userB } from './auth-helpers';

// ---------------------------------------------------------------------------
// Store, against a fake Supabase client that records every call
// ---------------------------------------------------------------------------

type Result = { data: unknown; error: unknown };
type Call = [method: string, ...args: unknown[]];
let calls: Call[] = [];
let resultsFor: Record<string, Result> = {};
const empty: Result = { data: null, error: null };

function builder(table: string) {
  calls.push(['from', table]);
  const result = () => resultsFor[table] ?? empty;
  const chain: Record<string, unknown> = {};
  for (const method of ['select', 'upsert', 'delete', 'eq', 'order'] as const) {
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
  createContextClient: () => ({ from: (table: string) => builder(table) }),
}));

const { createSupabaseFavoriteStore } = await import('../src/stores/favorites');

const config = {
  url: 'https://project.supabase.co',
  publishableKey: 'sb_publishable_test',
};
const scope = { accessToken: 'user-token', userId: userA.id };
const routineId = '00000000-0000-4000-8000-0000000000a1';
const pgError = (code: string) =>
  ({
    code,
    message: 'nope',
    details: '',
    hint: '',
  }) as unknown as PostgrestError;

beforeEach(() => {
  calls = [];
  resultsFor = {};
});

describe('favorite store', () => {
  const store = () => createSupabaseFavoriteStore(config);

  it('favorites a published routine for the caller without overwriting', async () => {
    resultsFor.routines = { data: { id: routineId }, error: null };

    await expect(store().add({ ...scope, routineId })).resolves.toBe(true);

    expect(calls).toContainEqual(['eq', 'status', 'published']);
    expect(calls).toContainEqual([
      'upsert',
      { user_id: userA.id, routine_id: routineId },
      { onConflict: 'user_id,routine_id', ignoreDuplicates: true },
    ]);
  });

  it('reports a routine that is missing or unpublished without writing', async () => {
    await expect(store().add({ ...scope, routineId })).resolves.toBe(false);
    expect(calls.some(([method]) => method === 'upsert')).toBe(false);
  });

  it('treats a routine that changed under it as not found', async () => {
    resultsFor.routines = { data: { id: routineId }, error: null };
    for (const code of ['42501', '23503']) {
      resultsFor.routine_favorites = { data: null, error: pgError(code) };
      await expect(store().add({ ...scope, routineId })).resolves.toBe(false);
    }
  });

  it('turns other database failures into errors', async () => {
    resultsFor.routines = { data: { id: routineId }, error: null };
    resultsFor.routine_favorites = { data: null, error: pgError('XX000') };
    await expect(store().add({ ...scope, routineId })).rejects.toBeInstanceOf(
      AppError,
    );
  });

  it('removes only the caller’s own row', async () => {
    await store().remove({ ...scope, routineId });

    expect(calls).toContainEqual(['delete']);
    expect(calls).toContainEqual(['eq', 'user_id', userA.id]);
    expect(calls).toContainEqual(['eq', 'routine_id', routineId]);
  });

  it('lists the caller’s published favorites, newest first, as summaries', async () => {
    resultsFor.routine_favorites = {
      data: [
        {
          created_at: '2026-12-20T10:00:00+00:00',
          routine: {
            id: routineId,
            title: 'Strength',
            description: 'Lift',
            goal: 'strength',
            level: 'beginner',
            duration_minutes: 30,
            equipment: ['barbell'],
            exercises: [{ name: 'Squat' }, { name: 'Row' }],
            published_at: '2026-12-16T11:00:00+00:00',
          },
        },
      ],
      error: null,
    };

    const list = await store().list(scope);

    expect(calls).toContainEqual(['eq', 'user_id', userA.id]);
    expect(calls).toContainEqual(['eq', 'routine.status', 'published']);
    expect(calls).toContainEqual(['order', 'created_at', { ascending: false }]);
    expect(list).toEqual([
      {
        id: routineId,
        title: 'Strength',
        description: 'Lift',
        goal: 'strength',
        level: 'beginner',
        durationMinutes: 30,
        equipment: ['barbell'],
        exerciseCount: 2,
        publishedAt: '2026-12-16T11:00:00.000Z',
      },
    ]);
    expect(favoriteRoutinesSchema.safeParse({ routines: list }).success).toBe(
      true,
    );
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
    { name: 'Plank', sets: 3, durationSeconds: 30 },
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

const favorite = (t: TestApp, id: string, token = tokens.member) =>
  t.app.request(
    `/v1/routines/${id}/favorite`,
    bearer(token, { method: 'PUT' }),
  );
const unfavorite = (t: TestApp, id: string, token = tokens.member) =>
  t.app.request(
    `/v1/routines/${id}/favorite`,
    bearer(token, { method: 'DELETE' }),
  );
const list = async (t: TestApp, token = tokens.member) => {
  const response = await t.app.request(
    '/v1/me/favorite-routines',
    bearer(token),
  );
  const body = (await response.json()) as { routines: { id: string }[] };
  return { response, ids: body.routines.map((r) => r.id), body };
};

describe('favorite routes', () => {
  it('favorites a published routine and lists it', async () => {
    const t = createSprint2TestApp();
    const id = await createRoutine(t);

    const response = await favorite(t, id);

    expect(response.status).toBe(204);
    expect(await response.text()).toBe('');
    const { ids, body } = await list(t);
    expect(ids).toEqual([id]);
    expect(body.routines[0]).toMatchObject({
      title: draft.title,
      goal: 'strength',
      level: 'beginner',
      durationMinutes: 45,
      equipment: [],
      exerciseCount: 2,
    });
    expect(body.routines[0]).not.toHaveProperty('exercises');
  });

  it('favorites idempotently', async () => {
    const t = createSprint2TestApp();
    const id = await createRoutine(t);

    expect((await favorite(t, id)).status).toBe(204);
    expect((await favorite(t, id)).status).toBe(204);

    expect((await list(t)).ids).toEqual([id]);
  });

  it('unfavorites idempotently, even when never favorited', async () => {
    const t = createSprint2TestApp();
    const id = await createRoutine(t);

    expect((await unfavorite(t, id)).status).toBe(204);
    await favorite(t, id);
    expect((await unfavorite(t, id)).status).toBe(204);
    expect((await unfavorite(t, id)).status).toBe(204);

    expect((await list(t)).ids).toEqual([]);
  });

  it('answers 404 for a draft, unknown or malformed routine id', async () => {
    const t = createSprint2TestApp();
    const draftId = await createRoutine(t, false);

    for (const id of [
      draftId,
      '00000000-0000-4000-8000-00000000ffff',
      'not-a-uuid',
    ]) {
      const response = await favorite(t, id);
      expect(response.status, id).toBe(404);
    }
    expect((await list(t)).ids).toEqual([]);
  });

  it('lists newest favorite first', async () => {
    const t = createSprint2TestApp();
    const first = await createRoutine(t);
    const second = await createRoutine(t);
    await favorite(t, first);
    await favorite(t, second);

    expect((await list(t)).ids).toEqual([second, first]);
  });

  it('keeps each account’s favorites separate', async () => {
    const t = createSprint2TestApp();
    const id = await createRoutine(t);
    await favorite(t, id);

    expect((await list(t, tokens.other)).ids).toEqual([]);

    // Another account removing "the" favorite does not touch the first account's.
    await favorite(t, id, tokens.other);
    await unfavorite(t, id, tokens.other);
    expect((await list(t)).ids).toEqual([id]);
    expect((await list(t, tokens.other)).ids).toEqual([]);
  });

  it('takes the user from the session, never from the request', async () => {
    const t = createSprint2TestApp();
    const id = await createRoutine(t);

    await t.app.request(
      `/v1/routines/${id}/favorite?userId=${userB.id}`,
      json(tokens.member, 'PUT', { userId: userB.id }),
    );

    expect(t.favorites.store.add).toHaveBeenCalledWith(
      expect.objectContaining({ userId: userA.id, routineId: id }),
    );
    expect((await list(t, tokens.other)).ids).toEqual([]);
  });

  it('drops a routine from the list once it is unpublished', async () => {
    const t = createSprint2TestApp();
    const id = await createRoutine(t);
    await favorite(t, id);

    await t.app.request(
      `/v1/admin/routines/${id}/unpublish`,
      bearer(tokens.admin, { method: 'POST' }),
    );

    expect((await list(t)).ids).toEqual([]);
    expect((await favorite(t, id)).status).toBe(404);
  });

  it('requires a signed-in user', async () => {
    const t = createSprint2TestApp();
    const id = await createRoutine(t);

    const requests: [string, string][] = [
      ['PUT', `/v1/routines/${id}/favorite`],
      ['DELETE', `/v1/routines/${id}/favorite`],
      ['GET', '/v1/me/favorite-routines'],
    ];
    for (const [method, path] of requests) {
      const response = await t.app.request(path, { method });
      expect(response.status, `${method} ${path}`).toBe(401);
    }
    expect(t.favorites.store.add).not.toHaveBeenCalled();
    expect(t.favorites.store.remove).not.toHaveBeenCalled();
    expect(t.favorites.store.list).not.toHaveBeenCalled();
  });
});
