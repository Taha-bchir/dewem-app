import { describe, expect, it } from 'vitest';
import {
  completedWorkoutListSchema,
  type WorkoutSession,
} from '@dewem/validators';
import { userA, userB } from './auth-helpers';
import { bearer, tokens } from './sprint2-helpers';
import { createSprint3TestApp } from './sprint3-helpers';

const url = '/v1/me/workout-history';
const id = (n: number) => `00000000-0000-4000-8000-0000000002${n}0`;

const workout = (
  n: number,
  completedAt: string | null,
  overrides: Partial<WorkoutSession> = {},
): WorkoutSession => ({
  id: id(n),
  routineId: id(9),
  routineTitle: 'Strength',
  status: completedAt ? 'completed' : 'in_progress',
  startedAt: '2026-12-01T08:00:00.000Z',
  completedAt,
  abandonedAt: null,
  updatedAt: '2026-12-01T09:00:00.000Z',
  exercises: [
    {
      position: 1,
      name: 'Squat',
      sets: 3,
      reps: 5,
      completedSets: 3,
      completedAt: '2026-12-01T08:30:00.000Z',
    },
  ],
  ...overrides,
});

function setUp() {
  const test = createSprint3TestApp();
  const add = (userId: string, session: WorkoutSession, seq: number) =>
    test.workoutSessions.rows.set(session.id, { userId, session, seq });
  // Started in another order than they were completed.
  add(userA.id, workout(1, '2026-12-20T10:00:00.000Z'), 3);
  add(userA.id, workout(2, '2026-12-22T23:30:00.000Z'), 1);
  add(userA.id, workout(3, null), 4);
  add(
    userA.id,
    workout(4, null, {
      status: 'abandoned',
      abandonedAt: '2026-12-21T10:00:00.000Z',
    }),
    5,
  );
  add(userB.id, workout(5, '2026-12-21T10:00:00.000Z'), 2);
  const read = async (query = '') => {
    const response = await test.app.request(url + query, bearer(tokens.member));
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    return completedWorkoutListSchema.parse(await response.json());
  };
  return { ...test, read };
}

describe('GET /v1/me/workout-history', () => {
  it('answers only the caller’s completed workouts, latest completed first', async () => {
    const body = await setUp().read();
    expect(body.workouts.map((item) => item.id)).toEqual([id(2), id(1)]);
    expect(body.page).toEqual({ total: 2, limit: 20, offset: 0 });
    expect(body.workouts[1]).toEqual({
      id: id(1),
      routineId: id(9),
      routineTitle: 'Strength',
      startedAt: '2026-12-01T08:00:00.000Z',
      completedAt: '2026-12-20T10:00:00.000Z',
      completedOn: '2026-12-20',
      updatedAt: '2026-12-01T09:00:00.000Z',
      exercises: workout(1, null).exercises,
    });
  });

  it('counts days in the user’s own time zone', async () => {
    const { read, settings } = setUp();
    // 23:30 UTC on the 22nd
    expect((await read('?from=2026-12-22&to=2026-12-22')).page.total).toBe(1);
    expect((await read('?from=2026-12-23')).page.total).toBe(0);

    settings.settings.set(userA.id, { timeZone: 'Europe/Paris' });
    expect((await read('?to=2026-12-22')).page.total).toBe(1);
    const { workouts, timeZone } = await read('?from=2026-12-23');
    expect(timeZone).toBe('Europe/Paris');
    expect(workouts).toMatchObject([{ id: id(2), completedOn: '2026-12-23' }]);
  });

  it('pages', async () => {
    const body = await setUp().read('?limit=1&offset=1');
    expect(body.workouts.map((item) => item.id)).toEqual([id(1)]);
    expect(body.page).toEqual({ total: 2, limit: 1, offset: 1 });
  });

  it.each([
    '?status=all',
    '?from=2026-13-01',
    '?to=9999-12-31',
    '?from=2026-12-22&to=2026-12-21',
    '?limit=51',
  ])('refuses query "%s"', async (query) => {
    const { app, workoutSessions } = setUp();
    const response = await app.request(url + query, bearer(tokens.member));
    expect(response.status).toBe(422);
    expect(workoutSessions.store.listCompleted).not.toHaveBeenCalled();
  });

  it('requires a signed-in user', async () => {
    expect((await setUp().app.request(url)).status).toBe(401);
  });
});
