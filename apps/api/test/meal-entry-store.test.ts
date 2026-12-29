import { beforeEach, describe, expect, it, vi } from 'vitest';
import { userA } from './auth-helpers';
import { entryIds, foods, mealEntry } from './sprint3-helpers';

// A fake Supabase client: every call is recorded, and each query takes the next result.
type Result = { data: unknown; error: unknown; count?: number };
type Call = [method: string, ...args: unknown[]];
let calls: Call[] = [];
let results: Result[] = [];

function builder(table: string) {
  calls.push(['from', table]);
  const next = () => results.shift() ?? { data: null, error: null };
  const chain: Record<string, unknown> = {};
  for (const method of ['select', 'update', 'delete', 'eq', 'order', 'range']) {
    chain[method] = (...args: unknown[]) => {
      calls.push([method, ...args]);
      return chain;
    };
  }
  chain.maybeSingle = () => Promise.resolve(next());
  chain.then = (resolve: (value: Result) => unknown) => resolve(next());
  return chain;
}

vi.mock('@supabase/server/core', () => ({
  createContextClient: () => ({ from: (table: string) => builder(table) }),
}));

const { createSupabaseMealEntryStore } =
  await import('../src/stores/meal-entries');

const store = () =>
  createSupabaseMealEntryStore({
    url: 'https://project.supabase.co',
    publishableKey: 'sb_publishable_test',
  });
const scope = { accessToken: 'user-token', userId: userA.id };
const dbError = (code: string) => ({ code, message: 'secret', details: '' });

const row = {
  id: entryIds.member,
  quantity: 50,
  quantity_unit: 'g',
  meal_type: 'breakfast',
  eaten_on: '2026-12-28',
  created_at: '2026-12-28T08:00:00+00:00',
  updated_at: '2026-12-28T08:00:00+00:00',
  food: {
    id: foods.oats.id,
    name: 'Oats',
    serving_size: 100,
    serving_unit: 'g',
    calories_kcal: 380,
    protein_g: 13,
    carbs_g: 68,
    fat_g: 6.5,
  },
};

beforeEach(() => {
  calls = [];
  results = [];
});

describe('listByDay', () => {
  const list = () => store().listByDay({ ...scope, date: '2026-12-28' });

  it('reads the caller’s entries for the day', async () => {
    results = [{ data: [row], error: null, count: 1 }];
    expect(await list()).toEqual([mealEntry()]);
    expect(calls).toContainEqual(['eq', 'user_id', userA.id]);
    expect(calls).toContainEqual(['eq', 'eaten_on', '2026-12-28']);
  });

  it('reads on when the server caps a response, so totals are never partial', async () => {
    results = [
      { data: [row, row], error: null, count: 3 },
      { data: [row], error: null, count: 3 },
    ];
    expect(await list()).toHaveLength(3);
    expect(calls.filter(([method]) => method === 'range')).toEqual([
      ['range', 0, 999],
      ['range', 2, 1001],
    ]);
  });

  it('hides database failures', async () => {
    results = [{ data: null, error: dbError('XX000') }];
    await expect(list()).rejects.toMatchObject({ code: 'INTERNAL_ERROR' });
  });
});

describe('update', () => {
  const update = (changes: object) =>
    store().update({ ...scope, id: entryIds.member, changes });

  it('changes only the caller’s entry', async () => {
    results = [{ data: row, error: null }];
    expect(await update({ quantity: 50 })).toEqual(mealEntry());
    expect(calls).toContainEqual(['update', { quantity: 50 }]);
    expect(calls).toContainEqual(['eq', 'id', entryIds.member]);
    expect(calls).toContainEqual(['eq', 'user_id', userA.id]);
  });

  it('answers null when no own entry matches', async () => {
    expect(await update({ quantity: 50 })).toBeNull();
  });

  it.each([
    ['an unknown food', null, 'foodId'],
    ['the wrong unit', { id: foods.egg.id }, 'quantityUnit'],
  ])('names the field for %s', async (_, food, field) => {
    results = [
      { data: null, error: dbError('23503') },
      { data: food, error: null },
    ];
    await expect(update({ foodId: foods.egg.id })).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      fields: [{ field }],
    });
  });

  it('hides other database failures', async () => {
    results = [{ data: null, error: dbError('XX000') }];
    await expect(update({ quantity: 1 })).rejects.toMatchObject({
      code: 'INTERNAL_ERROR',
    });
  });
});

describe('remove', () => {
  const remove = () => store().remove({ ...scope, id: entryIds.member });

  it('deletes only the caller’s entry', async () => {
    results = [{ data: { id: entryIds.member }, error: null }];
    expect(await remove()).toBe(true);
    expect(calls).toContainEqual(['delete']);
    expect(calls).toContainEqual(['eq', 'id', entryIds.member]);
    expect(calls).toContainEqual(['eq', 'user_id', userA.id]);
  });

  it('reports when nothing was deleted', async () => {
    expect(await remove()).toBe(false);
  });
});
