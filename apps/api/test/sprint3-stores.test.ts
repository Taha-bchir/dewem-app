import { beforeEach, describe, expect, it, vi } from 'vitest';
import { userA } from './auth-helpers';

// A fake Supabase client: every call is recorded, and each query takes the next result.
type Result = { data: unknown; error: unknown; count?: number };
type Call = [method: string, ...args: unknown[]];
let calls: Call[] = [];
let results: Result[] = [];

function builder(first: Call) {
  calls.push(first);
  const next = () => results.shift() ?? { data: null, error: null };
  const chain: Record<string, unknown> = {};
  for (const method of [
    'select',
    'upsert',
    'eq',
    'gte',
    'lte',
    'lt',
    'order',
    'range',
  ]) {
    chain[method] = (...args: unknown[]) => {
      calls.push([method, ...args]);
      return chain;
    };
  }
  chain.single = () => Promise.resolve(next());
  chain.maybeSingle = () => Promise.resolve(next());
  chain.then = (resolve: (value: Result) => unknown) => resolve(next());
  return chain;
}

vi.mock('@supabase/server/core', () => ({
  createContextClient: () => ({
    from: (table: string) => builder(['from', table]),
    rpc: (name: string) => builder(['rpc', name]),
  }),
}));

const { createSupabaseCalorieTargetStore } =
  await import('../src/stores/calorie-targets');
const { createSupabaseMealEntryStore } =
  await import('../src/stores/meal-entries');
const { createSupabaseUserSettingsStore } =
  await import('../src/stores/user-settings');
const { createSupabaseWorkoutSessionStore } =
  await import('../src/stores/workout-sessions');

const config = {
  url: 'https://project.supabase.co',
  publishableKey: 'sb_publishable_test',
};
const scope = { accessToken: 'user-token', userId: userA.id };
const dbError = (code: string, details = '') => ({
  code,
  message: 'secret',
  details,
});
const failure = { data: null, error: dbError('XX000') };

beforeEach(() => {
  calls = [];
  results = [];
});

describe('meal entry store: listByRange', () => {
  it('reads the caller’s entries for the days, in a stable order', async () => {
    results = [{ data: [], error: null, count: 0 }];
    const store = createSupabaseMealEntryStore(config);
    expect(
      await store.listByRange({
        ...scope,
        from: '2026-12-28',
        to: '2027-01-03',
      }),
    ).toEqual([]);
    expect(calls).toContainEqual(['eq', 'user_id', userA.id]);
    expect(calls).toContainEqual(['gte', 'eaten_on', '2026-12-28']);
    expect(calls).toContainEqual(['lte', 'eaten_on', '2027-01-03']);
    expect(
      calls.flatMap(([method, column]) => (method === 'order' ? [column] : [])),
    ).toEqual(['eaten_on', 'created_at', 'id']);
  });
});

describe('workout session store: listCompleted', () => {
  const list = (range: { from?: Date; before?: Date } = {}) =>
    createSupabaseWorkoutSessionStore(config).listCompleted({
      ...scope,
      ...range,
      page: { limit: 20, offset: 40 },
    });
  const row = {
    id: 'session',
    routine_id: 'routine',
    routine_title: 'Strength',
    exercises: [{ name: 'Squat', sets: 3, reps: 5 }],
    status: 'completed',
    started_at: '2026-12-20T10:00:00+00:00',
    completed_at: '2026-12-20T11:00:00+00:00',
    abandoned_at: null,
    updated_at: '2026-12-20T11:00:00+00:00',
    workout_session_exercises: [
      {
        position: 1,
        target_sets: 3,
        completed_sets: 3,
        completed_at: '2026-12-20T10:30:00+00:00',
      },
    ],
  };

  it('asks only for the caller’s completed sessions, by completion date', async () => {
    results = [{ data: [row], error: null, count: 41 }];
    const from = new Date('2026-12-19T23:00:00Z');
    const before = new Date('2026-12-20T23:00:00Z');
    const { sessions, total } = await list({ from, before });

    expect(total).toBe(41);
    expect(sessions).toMatchObject([
      {
        status: 'completed',
        completedAt: '2026-12-20T11:00:00.000Z',
        exercises: [{ position: 1, name: 'Squat', completedSets: 3 }],
      },
    ]);
    expect(calls).toContainEqual(['eq', 'user_id', userA.id]);
    expect(calls).toContainEqual(['eq', 'status', 'completed']);
    expect(calls).toContainEqual(['gte', 'completed_at', from.toISOString()]);
    expect(calls).toContainEqual(['lt', 'completed_at', before.toISOString()]);
    expect(calls).toContainEqual([
      'order',
      'completed_at',
      { ascending: false },
    ]);
    expect(calls).toContainEqual(['range', 40, 59]);
  });

  it('answers an empty page past the last session, and hides failures', async () => {
    results = [
      {
        data: null,
        error: dbError(
          'PGRST103',
          'An offset of 40 was requested, but there are only 3 rows.',
        ),
      },
      failure,
    ];
    expect(await list()).toEqual({ sessions: [], total: 3 });
    await expect(list()).rejects.toMatchObject({ code: 'INTERNAL_ERROR' });
  });
});

describe('user settings store', () => {
  const store = createSupabaseUserSettingsStore(config);

  it.each([
    ['the saved zone', { time_zone: 'Asia/Tokyo' }, 'Asia/Tokyo'],
    ['UTC without a row', null, 'UTC'],
    ['UTC for a zone that does not exist', { time_zone: 'Nowhere' }, 'UTC'],
  ])('reads %s', async (_, data, timeZone) => {
    results = [{ data, error: null }];
    expect(await store.read(scope)).toEqual({ timeZone });
    expect(calls).toContainEqual(['eq', 'user_id', userA.id]);
  });

  it('saves the caller’s own row, and hides failures', async () => {
    results = [{ data: { time_zone: 'Asia/Tokyo' }, error: null }, failure];
    const update = () =>
      store.update({ ...scope, changes: { timeZone: 'Asia/Tokyo' } });
    expect(await update()).toEqual({ timeZone: 'Asia/Tokyo' });
    expect(calls).toContainEqual([
      'upsert',
      { user_id: userA.id, time_zone: 'Asia/Tokyo' },
      { onConflict: 'user_id' },
    ]);
    await expect(update()).rejects.toMatchObject({ code: 'INTERNAL_ERROR' });
  });
});

describe('calorie target store', () => {
  const store = createSupabaseCalorieTargetStore(config);
  const row = {
    birth_date: '1996-06-15',
    sex: 'female',
    height_cm: 165,
    weight_kg: 60.5,
    activity_level: null,
    needs_medical_guidance: false,
    body_fat_percent: 27.5,
    pace: 'gentle',
  };

  it('reads the inputs, all null before the first save', async () => {
    results = [
      { data: row, error: null },
      { data: null, error: null },
    ];
    expect(await store.readInputs(scope)).toEqual({
      birthDate: '1996-06-15',
      sex: 'female',
      heightCm: 165,
      weightKg: 60.5,
      activityLevel: null,
      needsMedicalGuidance: false,
      bodyFatPercent: 27.5,
      pace: 'gentle',
    });
    expect(calls).toContainEqual(['eq', 'user_id', userA.id]);
    expect(Object.values(await store.readInputs(scope))).toEqual(
      Array(8).fill(null),
    );
  });

  it('sends only the changed inputs, for the caller', async () => {
    results = [{ data: row, error: null }];
    await store.saveInputs({
      ...scope,
      changes: { weightKg: 60.5, activityLevel: null, pace: 'gentle' },
    });
    const sent = calls.find(([method]) => method === 'upsert')!;
    // As JSON, like on the wire: undefined fields disappear, null ones stay.
    expect(JSON.parse(JSON.stringify(sent[1]))).toEqual({
      user_id: userA.id,
      weight_kg: 60.5,
      activity_level: null,
      pace: 'gentle',
    });
  });

  it('reads the target the database calculated, or null', async () => {
    results = [
      {
        data: {
          user_id: userA.id,
          calories_kcal: 1740,
          formula: 'katch_mcardle',
          bmr_kcal: 1320,
          maintenance_kcal: 2046,
          goal_adjustment_percent: -15,
          limited_by: null,
          raised_to_minimum: false,
          calculated_at: '2026-12-29T08:00:00+00:00',
        },
        error: null,
      },
      { data: null, error: null },
      failure,
    ];
    expect(await store.readTarget(scope)).toEqual({
      caloriesKcal: 1740,
      formula: 'katch_mcardle',
      bmrKcal: 1320,
      maintenanceKcal: 2046,
      goalAdjustmentPercent: -15,
      limitedBy: null,
      raisedToMinimum: false,
      calculatedAt: '2026-12-29T08:00:00.000Z',
    });
    expect(calls).toContainEqual(['rpc', 'get_calorie_target']);
    expect(await store.readTarget(scope)).toBeNull();
    await expect(store.readTarget(scope)).rejects.toMatchObject({
      code: 'INTERNAL_ERROR',
    });
  });
});
