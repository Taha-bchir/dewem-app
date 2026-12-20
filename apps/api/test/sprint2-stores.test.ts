import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PostgrestError } from '@supabase/supabase-js';
import { AppError } from '@dewem/utils';

// A fake Supabase client: every call is recorded, and each query resolves to `nextResult`.
type Result = { data: unknown; error: unknown; count?: number };
type Call = [method: string, ...args: unknown[]];
let calls: Call[] = [];
let nextResult: Result = { data: null, error: null };
/** Results for specific queries, by `from:<table>` or `rpc:<function>`. */
let resultsFor: Record<string, Result> = {};

function builder(first: Call) {
  calls.push(first);
  const result = () =>
    resultsFor[`${first[0]}:${String(first[1])}`] ?? nextResult;
  const chain: Record<string, unknown> = {};
  for (const method of [
    'select',
    'insert',
    'update',
    'eq',
    'in',
    'contains',
    'order',
    'limit',
    'range',
    'or',
    'gte',
    'lte',
    'overlaps',
    'containedBy',
  ]) {
    chain[method] = (...args: unknown[]) => {
      calls.push([method, ...args]);
      return chain;
    };
  }
  chain.single = () => Promise.resolve(result());
  chain.maybeSingle = () => Promise.resolve(result());
  chain.then = (resolve: (value: Result) => unknown) => resolve(result());
  return chain;
}

const createContextClient = vi.fn((options: unknown) => {
  void options;
  return {
    from: (table: string) => builder(['from', table]),
    rpc: (fn: string, args?: unknown) => builder(['rpc', fn, args]),
  };
});

vi.mock('@supabase/server/core', () => ({
  createContextClient: (options: unknown) => createContextClient(options),
}));

const { createSupabaseFitnessGoalStore } =
  await import('../src/stores/fitness-goals');
const { createSupabaseCoachApplicationStore } =
  await import('../src/stores/coach-applications');
const {
  buildSearchFilter,
  createSupabaseRoutineStore,
  toRoutine,
  toRoutineDetail,
} = await import('../src/stores/routines');
const { databaseError } = await import('../src/lib/supabase');

const config = {
  url: 'https://project.supabase.co',
  publishableKey: 'sb_publishable_test',
};
const scope = {
  accessToken: 'user-token',
  userId: '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b',
};
const pgError = (code: string, message = 'database said no') =>
  ({ code, message, details: '', hint: '' }) as unknown as PostgrestError;

const applicationRow = {
  id: '00000000-0000-4000-8000-000000000001',
  user_id: scope.userId,
  status: 'pending',
  headline: 'Coach',
  bio: 'Bio',
  qualifications: 'Certs',
  experience_years: 3,
  specialties: ['strength'],
  age_groups: ['adults'],
  reviewed_by: null,
  reviewed_at: null,
  decision_reason: null,
  created_at: '2026-12-16T10:00:00+00:00',
  updated_at: '2026-12-16T10:00:00+00:00',
};

const routineRow = {
  id: '00000000-0000-4000-8000-000000000002',
  title: 'Strength',
  description: 'Lift',
  level: 'beginner',
  goal: 'strength',
  duration_minutes: 30,
  exercises: [{ name: 'Squat', sets: 3, reps: 5 }],
  equipment: ['barbell', 'bench'],
  status: 'published',
  published_at: '2026-12-16T11:00:00+00:00',
  created_by: scope.userId,
  updated_by: scope.userId,
  created_at: '2026-12-16T10:00:00+00:00',
  updated_at: '2026-12-16T11:00:00+00:00',
};

beforeEach(() => {
  vi.clearAllMocks();
  calls = [];
  nextResult = { data: null, error: null };
  resultsFor = {};
});

describe('databaseError', () => {
  it.each([
    ['42501', 'FORBIDDEN'],
    ['P0002', 'NOT_FOUND'],
    ['23505', 'CONFLICT'],
    ['55000', 'CONFLICT'],
    ['XX000', 'INTERNAL_ERROR'],
  ])('maps %s to %s and hides the database message', (code, expected) => {
    const error = databaseError(pgError(code, 'secret internals'));
    expect(error.code).toBe(expected);
    expect(error.message).not.toContain('secret');
  });
});

describe('fitness goal store', () => {
  it('reads as the user, scoped to their id, in canonical order', async () => {
    nextResult = {
      data: [{ goal: 'mobility' }, { goal: 'weight_loss' }],
      error: null,
    };

    const goals = await createSupabaseFitnessGoalStore(config).read(scope);

    expect(goals).toEqual(['weight_loss', 'mobility']);
    expect(createContextClient).toHaveBeenCalledWith(
      expect.objectContaining({ auth: { token: 'user-token' } }),
    );
    expect(calls).toContainEqual(['from', 'user_fitness_goals']);
    expect(calls).toContainEqual(['eq', 'user_id', scope.userId]);
  });

  it('replaces the selection through set_fitness_goals in one call', async () => {
    nextResult = { data: [{ goal: 'strength' }], error: null };

    const goals = await createSupabaseFitnessGoalStore(config).replace({
      ...scope,
      goals: ['strength'],
    });

    expect(goals).toEqual(['strength']);
    expect(calls[0]).toEqual([
      'rpc',
      'set_fitness_goals',
      { goals: ['strength'] },
    ]);
  });

  it('fails safely when Supabase is not configured', async () => {
    await expect(
      createSupabaseFitnessGoalStore({}).read(scope),
    ).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
    });
  });
});

describe('coach application store', () => {
  const store = () => createSupabaseCoachApplicationStore(config);

  it('submits only the application fields, never a status', async () => {
    nextResult = { data: applicationRow, error: null };

    const application = await store().submit({
      ...scope,
      input: {
        headline: 'Coach',
        bio: 'Bio',
        qualifications: 'Certs',
        experienceYears: 3,
        specialties: ['strength'],
        ageGroups: ['adults'],
      },
    });

    const insert = calls.find(([method]) => method === 'insert')?.[1];
    expect(insert).not.toHaveProperty('status');
    expect(insert).toMatchObject({
      user_id: scope.userId,
      experience_years: 3,
      age_groups: ['adults'],
    });
    expect(application).toMatchObject({
      status: 'pending',
      experienceYears: 3,
      submittedAt: '2026-12-16T10:00:00.000Z',
    });
  });

  it('answers CONFLICT when an open application already exists', async () => {
    nextResult = { data: null, error: pgError('23505') };

    const result = store().submit({ ...scope, input: {} as never });

    await expect(result).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('reviews through review_coach_application', async () => {
    nextResult = {
      data: {
        ...applicationRow,
        status: 'rejected',
        reviewed_at: applicationRow.created_at,
      },
      error: null,
    };
    resultsFor['from:profiles'] = {
      data: [{ id: scope.userId, display_name: 'Alex' }],
      error: null,
    };

    const reviewed = await store().review({
      accessToken: 'admin-token',
      id: applicationRow.id,
      decision: 'rejected',
      reason: 'No',
    });

    expect(calls[0]).toEqual([
      'rpc',
      'review_coach_application',
      { application_id: applicationRow.id, decision: 'rejected', reason: 'No' },
    ]);
    expect(calls).toContainEqual(['in', 'id', [scope.userId]]);
    expect(reviewed).toMatchObject({
      status: 'rejected',
      applicantName: 'Alex',
    });
  });

  it.each([
    ['55000', 'already reviewed', 'CONFLICT'],
    ['42501', 'admins cannot review their own coach application', 'FORBIDDEN'],
    ['42501', 'only admins can review coach applications', 'FORBIDDEN'],
    ['P0002', 'coach application not found', 'NOT_FOUND'],
  ])('maps review error %s (%s) to %s', async (code, message, expected) => {
    nextResult = { data: null, error: pgError(code, message) };

    const result = store().review({
      accessToken: 'admin-token',
      id: applicationRow.id,
      decision: 'approved',
    });

    await expect(result).rejects.toBeInstanceOf(AppError);
    await expect(result).rejects.toMatchObject({ code: expected });
  });

  it('lists active coaches through list_active_coaches with filters', async () => {
    nextResult = {
      data: [
        {
          user_id: scope.userId,
          display_name: 'Alex',
          headline: 'Coach',
          bio: 'Bio',
          qualifications: 'Certs',
          experience_years: 3,
          specialties: ['strength'],
          age_groups: ['adults'],
          approved_at: '2026-12-16T12:00:00+00:00',
        },
      ],
      error: null,
    };

    const coaches = await store().listActiveCoaches({
      accessToken: 'user-token',
      filters: { specialty: 'strength', ageGroup: 'adults' },
    });

    expect(calls[0]).toEqual(['rpc', 'list_active_coaches', undefined]);
    expect(calls).toContainEqual(['contains', 'specialties', ['strength']]);
    expect(calls).toContainEqual(['contains', 'age_groups', ['adults']]);
    expect(coaches).toEqual([
      expect.objectContaining({
        userId: scope.userId,
        displayName: 'Alex',
        approvedAt: '2026-12-16T12:00:00.000Z',
      }),
    ]);
  });
});

describe('routine store', () => {
  const store = () => createSupabaseRoutineStore(config);

  it('only ever reads published routines for the library', async () => {
    nextResult = { data: [routineRow], error: null };

    const { routines } = await store().listPublished({
      accessToken: 'user-token',
      filters: { goals: ['strength', 'mobility'] },
      page: { limit: 20, offset: 0 },
    });

    expect(calls).toContainEqual(['eq', 'status', 'published']);
    expect(calls).toContainEqual(['in', 'goal', ['strength', 'mobility']]);
    expect(routines[0]).toEqual({
      id: routineRow.id,
      title: 'Strength',
      description: 'Lift',
      goal: 'strength',
      level: 'beginner',
      durationMinutes: 30,
      equipment: ['barbell', 'bench'],
      exerciseCount: 1,
      publishedAt: '2026-12-16T11:00:00.000Z',
    });
  });

  it('selects summary columns, orders stably and pages', async () => {
    nextResult = { data: [routineRow], error: null };

    await store().listPublished({
      accessToken: 'user-token',
      page: { limit: 10, offset: 20 },
    });

    expect(calls).toContainEqual([
      'order',
      'published_at',
      { ascending: false },
    ]);
    expect(calls).toContainEqual(['order', 'id', { ascending: true }]);
    expect(calls).toContainEqual(['range', 20, 29]);
    const select = calls.find((c) => c[0] === 'select');
    expect(String(select?.[1])).not.toContain('*');
    expect(select?.[2]).toEqual({ count: 'exact' });
  });

  it('applies text, duration, goal, level and equipment filters', async () => {
    await store().listPublished({
      accessToken: 'user-token',
      filters: {
        q: 'core',
        goal: 'strength',
        level: 'beginner',
        minDuration: 20,
        maxDuration: 40,
        equipment: ['mat'],
      },
      page: { limit: 20, offset: 0 },
    });

    expect(calls).toContainEqual(['or', buildSearchFilter('core')]);
    expect(calls).toContainEqual(['eq', 'goal', 'strength']);
    expect(calls).toContainEqual(['eq', 'level', 'beginner']);
    expect(calls).toContainEqual(['gte', 'duration_minutes', 20]);
    expect(calls).toContainEqual(['lte', 'duration_minutes', 40]);
    expect(calls).toContainEqual(['overlaps', 'equipment', ['mat', 'none']]);
    expect(calls).toContainEqual(['containedBy', 'equipment', ['mat', 'none']]);
  });

  it('adds no filters when none are given', async () => {
    await store().listPublished({
      accessToken: 'user-token',
      page: { limit: 20, offset: 0 },
    });

    for (const method of ['or', 'gte', 'lte', 'overlaps', 'containedBy']) {
      expect(
        calls.some((c) => c[0] === method),
        method,
      ).toBe(false);
    }
  });

  it('reports the total and treats an offset past the end as empty', async () => {
    nextResult = { data: [routineRow], error: null, count: 41 } as Result;
    const first = await store().listPublished({
      accessToken: 'user-token',
      page: { limit: 1, offset: 0 },
    });
    expect(first.total).toBe(41);

    nextResult = {
      data: null,
      error: {
        code: 'PGRST103',
        message: 'Requested range not satisfiable',
        details: 'An offset of 50 was requested, but there are only 3 rows.',
        hint: '',
      },
    };
    expect(
      await store().listPublished({
        accessToken: 'user-token',
        page: { limit: 10, offset: 50 },
      }),
    ).toEqual({ routines: [], total: 3 });
  });

  it('escapes search text so it is matched literally', () => {
    expect(buildSearchFilter('100%_done')).toBe(
      'title.ilike."%100\\\\%\\\\_done%",description.ilike."%100\\\\%\\\\_done%"',
    );
    // Commas, parentheses and quotes stay inside the quoted value.
    expect(buildSearchFilter('a,b)"c')).toBe(
      'title.ilike."%a,b)\\"c%",description.ilike."%a,b)\\"c%"',
    );
    expect(buildSearchFilter('a*b')).toContain('%a_b%');
  });

  it('turns a routine into a detail with 1-based positions', () => {
    const detail = toRoutineDetail(
      toRoutine({
        ...routineRow,
        exercises: [
          { name: 'Squat', sets: 3, reps: 5, notes: '' },
          { name: 'Plank', sets: 2, durationSeconds: 30, restSeconds: 0 },
        ],
      } as never),
    );

    expect(detail).not.toHaveProperty('status');
    expect(detail.exercises).toEqual([
      { position: 1, name: 'Squat', sets: 3, reps: 5 },
      {
        position: 2,
        name: 'Plank',
        sets: 2,
        durationSeconds: 30,
        restSeconds: 0,
      },
    ]);
  });

  it('filters single library reads on status too', async () => {
    await store().getPublished({
      accessToken: 'user-token',
      id: routineRow.id,
    });

    expect(calls).toContainEqual(['eq', 'status', 'published']);
    expect(calls).toContainEqual(['eq', 'id', routineRow.id]);
  });

  it('creates without a status and records who wrote it', async () => {
    nextResult = {
      data: { ...routineRow, status: 'draft', published_at: null },
      error: null,
    };

    await store().create({
      ...scope,
      input: {
        title: 'Strength',
        description: 'Lift',
        level: 'beginner',
        goal: 'strength',
        durationMinutes: 30,
        exercises: [{ name: 'Squat', sets: 3, reps: 5 }],
        equipment: ['barbell'],
      },
    });

    const insert = calls.find(([method]) => method === 'insert')?.[1];
    expect(insert).not.toHaveProperty('status');
    expect(insert).toMatchObject({
      duration_minutes: 30,
      equipment: ['barbell'],
      created_by: scope.userId,
      updated_by: scope.userId,
    });
  });

  it('updates only the fields given', async () => {
    nextResult = { data: routineRow, error: null };

    await store().update({
      ...scope,
      id: routineRow.id,
      changes: { title: 'New' },
    });

    expect(calls).toContainEqual([
      'update',
      { title: 'New', updated_by: scope.userId },
    ]);
  });

  it('saves equipment on update when given', async () => {
    nextResult = { data: routineRow, error: null };

    await store().update({
      ...scope,
      id: routineRow.id,
      changes: { equipment: ['mat'] },
    });

    expect(calls).toContainEqual([
      'update',
      { equipment: ['mat'], updated_by: scope.userId },
    ]);
  });

  it('changes publication by status only; the database sets publishedAt', async () => {
    nextResult = { data: routineRow, error: null };

    await store().setStatus({
      ...scope,
      id: routineRow.id,
      status: 'published',
    });

    expect(calls).toContainEqual([
      'update',
      { status: 'published', updated_by: scope.userId },
    ]);
  });

  it('answers FORBIDDEN when row-level security refuses a write', async () => {
    nextResult = {
      data: null,
      error: pgError('42501', 'new row violates row-level security policy'),
    };

    await expect(
      store().setStatus({ ...scope, id: routineRow.id, status: 'published' }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('answers VALIDATION_FAILED when a check constraint refuses a write', async () => {
    nextResult = { data: null, error: pgError('23514') };

    await expect(
      store().update({
        ...scope,
        id: routineRow.id,
        changes: { durationMinutes: 999 },
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
  });
});
