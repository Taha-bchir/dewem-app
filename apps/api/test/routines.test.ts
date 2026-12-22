import { describe, expect, it } from 'vitest';
import {
  createRoutineSchema,
  routineLibraryQuerySchema,
  updateRoutineSchema,
} from '@dewem/validators';
import type { ApiErrorBody } from '@dewem/utils';
import { bearer, createSprint2TestApp, json, tokens } from './sprint2-helpers';

const routine = {
  title: 'Full-body strength',
  description: 'Three compound lifts for beginners.',
  level: 'beginner',
  goal: 'strength',
  durationMinutes: 45,
  exercises: [
    { name: 'Goblet squat', sets: 3, reps: 10, restSeconds: 90 },
    { name: 'Plank', sets: 3, durationSeconds: 30 },
  ],
};

type App = ReturnType<typeof createSprint2TestApp>['app'];

async function create(app: App, body: unknown = routine) {
  const response = await app.request(
    '/v1/admin/routines',
    json(tokens.admin, 'POST', body),
  );
  return {
    response,
    body: (await response.json()) as { id: string; status: string },
  };
}

const publish = (app: App, id: string, token = tokens.admin) =>
  app.request(
    `/v1/admin/routines/${id}/publish`,
    bearer(token, { method: 'POST' }),
  );

describe('routine schemas', () => {
  it('requires every field on create', () => {
    for (const field of Object.keys(routine)) {
      const body: Record<string, unknown> = { ...routine };
      delete body[field];
      expect(createRoutineSchema.safeParse(body).success, field).toBe(false);
    }
  });

  it('refuses invalid exercises, levels and a status', () => {
    for (const body of [
      { ...routine, exercises: [] },
      { ...routine, exercises: [{ name: 'Squat', sets: 3 }] },
      { ...routine, exercises: [{ name: '', sets: 3, reps: 5 }] },
      { ...routine, level: 'expert' },
      { ...routine, durationMinutes: 1 },
      { ...routine, status: 'published' },
    ]) {
      expect(createRoutineSchema.safeParse(body).success).toBe(false);
    }
  });

  it('defaults equipment to none listed and validates its values', () => {
    const parsed = createRoutineSchema.parse(routine);
    expect(parsed.equipment).toEqual([]);
    expect(
      createRoutineSchema.safeParse({ ...routine, equipment: ['kettlebell'] })
        .success,
    ).toBe(true);
    for (const equipment of [
      ['treadmill'],
      ['mat', 'mat'],
      ['none', 'mat'],
      'mat',
    ]) {
      expect(
        createRoutineSchema.safeParse({ ...routine, equipment }).success,
      ).toBe(false);
    }
    expect(
      updateRoutineSchema.safeParse({ equipment: ['bench'] }).success,
    ).toBe(true);
    expect(
      updateRoutineSchema.safeParse({ equipment: ['none', 'bench'] }).success,
    ).toBe(false);
    expect(updateRoutineSchema.safeParse({ equipment: ['none'] }).success).toBe(
      true,
    );
    expect(updateRoutineSchema.safeParse({ equipment: ['x'] }).success).toBe(
      false,
    );
    // An update without equipment must not reset it to the create default.
    expect(updateRoutineSchema.parse({ title: 'T' })).not.toHaveProperty(
      'equipment',
    );
  });

  it('accepts partial updates but not an empty one or a status', () => {
    expect(updateRoutineSchema.safeParse({ title: 'New title' }).success).toBe(
      true,
    );
    expect(updateRoutineSchema.safeParse({}).success).toBe(false);
    expect(updateRoutineSchema.safeParse({ status: 'published' }).success).toBe(
      false,
    );
  });
});

describe('admin routine management', () => {
  it('creates routines as drafts', async () => {
    const { app } = createSprint2TestApp();

    const { response, body } = await create(app);

    expect(response.status).toBe(201);
    expect(body).toMatchObject({
      status: 'draft',
      publishedAt: null,
      title: routine.title,
    });
  });

  it('answers 422 with the missing fields', async () => {
    const { app, routines } = createSprint2TestApp();

    const { response, body } = await create(app, { title: 'Only a title' });

    expect(response.status).toBe(422);
    const { error } = body as unknown as ApiErrorBody;
    const fields = (error.fields ?? []).map((f) => f.field);
    expect(fields).toEqual(
      expect.arrayContaining([
        'description',
        'level',
        'goal',
        'durationMinutes',
        'exercises',
      ]),
    );
    expect(routines.store.create).not.toHaveBeenCalled();
  });

  it('updates fields of a routine', async () => {
    const { app } = createSprint2TestApp();
    const { body } = await create(app);

    const response = await app.request(
      `/v1/admin/routines/${body.id}`,
      json(tokens.admin, 'PATCH', {
        title: '  Strength basics  ',
        durationMinutes: 40,
      }),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      title: 'Strength basics',
      durationMinutes: 40,
    });
  });

  it('answers 404 when updating a routine that does not exist', async () => {
    const { app } = createSprint2TestApp();

    const response = await app.request(
      '/v1/admin/routines/00000000-0000-4000-8000-0000000fffff',
      json(tokens.admin, 'PATCH', { title: 'Nope' }),
    );

    expect(response.status).toBe(404);
  });

  it('publishes and unpublishes', async () => {
    const { app, logger } = createSprint2TestApp();
    const { body } = await create(app);

    const published = await publish(app, body.id);
    expect(published.status).toBe(200);
    expect(await published.json()).toMatchObject({
      status: 'published',
      publishedAt: expect.any(String),
    });
    expect(logger.info).toHaveBeenCalledWith(
      'Routine published',
      expect.objectContaining({ routineId: body.id }),
    );

    const unpublished = await app.request(
      `/v1/admin/routines/${body.id}/unpublish`,
      bearer(tokens.admin, { method: 'POST' }),
    );
    expect(await unpublished.json()).toMatchObject({
      status: 'draft',
      publishedAt: null,
    });
  });

  it('treats publishing twice as a no-op', async () => {
    const { app, routines } = createSprint2TestApp();
    const { body } = await create(app);
    await publish(app, body.id);

    const again = await publish(app, body.id);

    expect(again.status).toBe(200);
    expect(routines.store.setStatus).toHaveBeenCalledTimes(1);
  });

  it('lists drafts and published routines for admins, filtered by status', async () => {
    const { app } = createSprint2TestApp();
    const first = await create(app);
    await create(app, { ...routine, title: 'Draft only' });
    await publish(app, first.body.id);

    const all = await app.request('/v1/admin/routines', bearer(tokens.admin));
    const drafts = await app.request(
      '/v1/admin/routines?status=draft',
      bearer(tokens.admin),
    );

    expect(
      ((await all.json()) as { routines: unknown[] }).routines,
    ).toHaveLength(2);
    expect(await drafts.json()).toMatchObject({
      routines: [{ title: 'Draft only' }],
    });
  });

  it('refuses every write from non-admins', async () => {
    const { app, routines } = createSprint2TestApp();
    const { body } = await create(app);

    const responses = await Promise.all([
      app.request('/v1/admin/routines', json(tokens.member, 'POST', routine)),
      app.request(
        `/v1/admin/routines/${body.id}`,
        json(tokens.member, 'PATCH', { title: 'x' }),
      ),
      publish(app, body.id, tokens.member),
      app.request(
        `/v1/admin/routines/${body.id}/unpublish`,
        bearer(tokens.member, { method: 'POST' }),
      ),
    ]);

    expect(responses.map((r) => r.status)).toEqual([403, 403, 403, 403]);
    expect(routines.store.create).toHaveBeenCalledTimes(1);
    expect(routines.store.update).not.toHaveBeenCalled();
    expect(routines.store.setStatus).not.toHaveBeenCalled();
  });
});

describe('member routine library', () => {
  it('lists only published routines', async () => {
    const { app } = createSprint2TestApp();
    const live = await create(app);
    await create(app, { ...routine, title: 'Still a draft' });
    await publish(app, live.body.id);

    const response = await app.request('/v1/routines', bearer(tokens.member));

    expect(response.status).toBe(200);
    const { routines } = (await response.json()) as {
      routines: { id: string }[];
    };
    expect(routines.map((r) => r.id)).toEqual([live.body.id]);
  });

  it('answers 404 for a draft and after unpublishing', async () => {
    const { app } = createSprint2TestApp();
    const { body } = await create(app);

    expect(
      (await app.request(`/v1/routines/${body.id}`, bearer(tokens.member)))
        .status,
    ).toBe(404);
    await publish(app, body.id);
    expect(
      (await app.request(`/v1/routines/${body.id}`, bearer(tokens.member)))
        .status,
    ).toBe(200);
    await app.request(
      `/v1/admin/routines/${body.id}/unpublish`,
      bearer(tokens.admin, { method: 'POST' }),
    );
    expect(
      (await app.request(`/v1/routines/${body.id}`, bearer(tokens.member)))
        .status,
    ).toBe(404);
  });

  it('filters by goal and level', async () => {
    const { app } = createSprint2TestApp();
    const strength = await create(app);
    const mobility = await create(app, {
      ...routine,
      goal: 'mobility',
      level: 'advanced',
    });
    await publish(app, strength.body.id);
    await publish(app, mobility.body.id);

    const response = await app.request(
      '/v1/routines?goal=mobility&level=advanced',
      bearer(tokens.member),
    );

    expect(await response.json()).toMatchObject({
      routines: [{ id: mobility.body.id }],
    });
  });

  it('matches the caller’s saved fitness goals with forMyGoals=true', async () => {
    const { app } = createSprint2TestApp();
    const strength = await create(app);
    const endurance = await create(app, { ...routine, goal: 'endurance' });
    await publish(app, strength.body.id);
    await publish(app, endurance.body.id);
    await app.request(
      '/v1/me/fitness-goals',
      json(tokens.member, 'PUT', { goals: ['endurance'] }),
    );

    const mine = await app.request(
      '/v1/routines?forMyGoals=true',
      bearer(tokens.member),
    );
    // A user with no saved goals still sees the whole library.
    const noGoals = await app.request(
      '/v1/routines?forMyGoals=true',
      bearer(tokens.other),
    );

    expect(await mine.json()).toMatchObject({
      routines: [{ id: endurance.body.id }],
    });
    expect(
      ((await noGoals.json()) as { routines: unknown[] }).routines,
    ).toHaveLength(2);
  });

  it('requires a signed-in user', async () => {
    const { app } = createSprint2TestApp();

    expect((await app.request('/v1/routines')).status).toBe(401);
  });
});

describe('routine library query schema', () => {
  const parse = (query: Record<string, string>) =>
    routineLibraryQuerySchema.safeParse(query);

  it('defaults paging and accepts no criteria', () => {
    expect(parse({})).toMatchObject({
      success: true,
      data: { limit: 20, offset: 0 },
    });
  });

  it('trims q and treats blank text as no search', () => {
    expect(parse({ q: '  squat ' }).data?.q).toBe('squat');
    expect(parse({ q: '   ' }).data?.q).toBeUndefined();
    expect(parse({ q: 'x'.repeat(100) }).success).toBe(true);
    expect(parse({ q: 'x'.repeat(101) }).success).toBe(false);
  });

  it('splits and dedupes equipment', () => {
    expect(parse({ equipment: 'mat, bench,mat' }).data?.equipment).toEqual([
      'mat',
      'bench',
    ]);
  });

  it('refuses invalid criteria', () => {
    const invalid: Record<string, string>[] = [
      { goal: 'flying' },
      { level: 'expert' },
      { equipment: 'treadmill' },
      { equipment: 'mat,' },
      { equipment: '' },
      { minDuration: '20.5' },
      { minDuration: '-1' },
      { minDuration: 'abc' },
      { maxDuration: '0' },
      { maxDuration: '241' },
      { minDuration: '40', maxDuration: '20' },
      { limit: '0' },
      { limit: '51' },
      { offset: '-1' },
      { forMyGoals: 'yes' },
      { sort: 'title' },
    ];
    for (const query of invalid) {
      expect(parse(query).success, JSON.stringify(query)).toBe(false);
    }
    expect(parse({ minDuration: '20', maxDuration: '20' }).success).toBe(true);
  });
});

describe('routine library search and detail', () => {
  type Summary = Record<string, unknown> & { id: string; title: string };
  type Listing = {
    routines: Summary[];
    page: { total: number; limit: number; offset: number };
  };

  async function seed(app: App) {
    const specs = [
      {
        ...routine,
        title: 'Core Blast',
        description: 'Abs 100% focus',
        goal: 'general_fitness',
        level: 'intermediate',
        durationMinutes: 20,
        equipment: ['mat'],
      },
      {
        ...routine,
        title: 'Heavy day',
        description: 'Barbell strength',
        goal: 'strength',
        level: 'advanced',
        durationMinutes: 60,
        equipment: ['barbell', 'bench'],
      },
      {
        ...routine,
        title: 'Bodyweight burner',
        description: 'No kit needed',
        goal: 'weight_loss',
        level: 'beginner',
        durationMinutes: 30,
        equipment: ['none'],
      },
      { ...routine, title: 'Unlisted gear', durationMinutes: 45 },
    ];
    const ids: Record<string, string> = {};
    for (const spec of specs) {
      const { body } = await create(app, spec);
      ids[spec.title] = body.id;
      await publish(app, body.id);
    }
    await create(app, { ...routine, title: 'Core draft' });
    return ids;
  }

  const list = async (app: App, query = '') => {
    const response = await app.request(
      `/v1/routines${query}`,
      bearer(tokens.member),
    );
    return { response, body: (await response.json()) as Listing };
  };
  const titles = (body: Listing) => body.routines.map((r) => r.title).sort();

  it('returns concise summaries without exercises, newest first', async () => {
    const { app } = createSprint2TestApp();
    await seed(app);

    const { response, body } = await list(app);

    expect(response.status).toBe(200);
    expect(body.page).toEqual({ total: 4, limit: 20, offset: 0 });
    expect(body.routines[0]).toEqual({
      id: expect.any(String),
      title: expect.any(String),
      description: expect.any(String),
      goal: expect.any(String),
      level: expect.any(String),
      durationMinutes: expect.any(Number),
      equipment: expect.any(Array),
      exerciseCount: 2,
      publishedAt: expect.any(String),
    });
    const dates = body.routines.map((r) => r.publishedAt as string);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it('pages through the library', async () => {
    const { app, routines } = createSprint2TestApp();
    await seed(app);

    const first = await list(app, '?limit=3');
    const second = await list(app, '?limit=3&offset=3');

    expect(first.body.routines).toHaveLength(3);
    expect(second.body.routines).toHaveLength(1);
    expect(second.body.page).toEqual({ total: 4, limit: 3, offset: 3 });
    expect(
      new Set(
        [...first.body.routines, ...second.body.routines].map((r) => r.id),
      ).size,
    ).toBe(4);
    expect(routines.store.listPublished).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: { limit: 3, offset: 3 } }),
    );
  });

  it('searches title and description case-insensitively, never drafts', async () => {
    const { app } = createSprint2TestApp();
    await seed(app);

    expect(titles((await list(app, '?q=CORE')).body)).toEqual(['Core Blast']);
    expect(titles((await list(app, '?q=barbell')).body)).toEqual(['Heavy day']);
    expect(titles((await list(app, '?q=%20nothing-like-this')).body)).toEqual(
      [],
    );
    // Blank text means no search.
    expect((await list(app, '?q=%20%20')).body.page.total).toBe(4);
  });

  it('passes search text through to the store as typed (trimmed)', async () => {
    const { app, routines } = createSprint2TestApp();
    await seed(app);

    await list(app, '?q=%20100%25_%20');

    expect(routines.store.listPublished).toHaveBeenLastCalledWith(
      expect.objectContaining({
        filters: expect.objectContaining({ q: '100%_' }),
      }),
    );
  });

  it('filters by duration range, inclusive', async () => {
    const { app } = createSprint2TestApp();
    await seed(app);

    expect(
      titles((await list(app, '?minDuration=30&maxDuration=45')).body),
    ).toEqual(['Bodyweight burner', 'Unlisted gear']);
    expect(titles((await list(app, '?maxDuration=20')).body)).toEqual([
      'Core Blast',
    ]);
    expect(titles((await list(app, '?minDuration=60')).body)).toEqual([
      'Heavy day',
    ]);
  });

  it('filters by equipment the member has, comma-separated or repeated', async () => {
    const { app } = createSprint2TestApp();
    await seed(app);

    // Needs only mat (plus anything needing nothing); unlisted equipment is not guessed.
    expect(titles((await list(app, '?equipment=mat')).body)).toEqual([
      'Bodyweight burner',
      'Core Blast',
    ]);
    expect(titles((await list(app, '?equipment=barbell,bench')).body)).toEqual([
      'Bodyweight burner',
      'Heavy day',
    ]);
    expect(
      titles(
        (await list(app, '?equipment=barbell&equipment=bench&equipment=mat'))
          .body,
      ),
    ).toEqual(['Bodyweight burner', 'Core Blast', 'Heavy day']);
    expect(titles((await list(app, '?equipment=none')).body)).toEqual([
      'Bodyweight burner',
    ]);
  });

  it('combines filters with AND', async () => {
    const { app } = createSprint2TestApp();
    const ids = await seed(app);

    const hit = await list(
      app,
      '?q=core&goal=general_fitness&level=intermediate&minDuration=10&maxDuration=25&equipment=mat',
    );
    expect(hit.body.routines.map((r) => r.id)).toEqual([ids['Core Blast']]);

    expect((await list(app, '?q=core&level=advanced')).body.page.total).toBe(0);
    expect(
      (await list(app, '?goal=strength&equipment=mat')).body.page.total,
    ).toBe(0);
  });

  it('answers 422 in the usual shape for invalid criteria', async () => {
    const { app, routines } = createSprint2TestApp();

    for (const query of [
      '?goal=flying',
      '?equipment=treadmill',
      '?minDuration=50&maxDuration=10',
      '?minDuration=1.5',
      '?limit=500',
      '?q=' + 'x'.repeat(101),
      '?unknown=1',
    ]) {
      const response = await app.request(
        `/v1/routines${query}`,
        bearer(tokens.member),
      );
      expect(response.status, query).toBe(422);
      const { error } = (await response.json()) as ApiErrorBody;
      expect(error.code).toBe('VALIDATION_FAILED');
      expect(error.fields?.length).toBeGreaterThan(0);
    }
    expect(routines.store.listPublished).not.toHaveBeenCalled();
  });

  it('returns the detail with positions and no invented fields', async () => {
    const { app } = createSprint2TestApp();
    const { body } = await create(app, {
      ...routine,
      exercises: [
        { name: 'Goblet squat', sets: 3, reps: 10, restSeconds: 90 },
        { name: 'Plank', sets: 3, durationSeconds: 30, notes: 'Brace' },
        { name: 'Lunge', sets: 2, reps: 8 },
      ],
    });
    await publish(app, body.id);

    const response = await app.request(
      `/v1/routines/${body.id}`,
      bearer(tokens.member),
    );

    expect(response.status).toBe(200);
    const detail = (await response.json()) as Record<string, unknown>;
    expect(detail).toMatchObject({
      id: body.id,
      title: routine.title,
      description: routine.description,
      goal: 'strength',
      level: 'beginner',
      durationMinutes: 45,
      equipment: [],
      publishedAt: expect.any(String),
    });
    expect(detail).not.toHaveProperty('status');
    expect(detail.exercises).toEqual([
      { position: 1, name: 'Goblet squat', sets: 3, reps: 10, restSeconds: 90 },
      {
        position: 2,
        name: 'Plank',
        sets: 3,
        durationSeconds: 30,
        notes: 'Brace',
      },
      { position: 3, name: 'Lunge', sets: 2, reps: 8 },
    ]);
  });

  it('answers 404 for an unknown or malformed id', async () => {
    const { app } = createSprint2TestApp();

    for (const id of ['00000000-0000-4000-8000-000000000099', 'nope']) {
      expect(
        (await app.request(`/v1/routines/${id}`, bearer(tokens.member))).status,
      ).toBe(404);
    }
  });
});
