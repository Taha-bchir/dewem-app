import { describe, expect, it } from 'vitest';
import { createRoutineSchema, updateRoutineSchema } from '@dewem/validators';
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
