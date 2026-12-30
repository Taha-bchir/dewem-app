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

const { createSupabaseMealEntryStore } =
  await import('../src/stores/meal-entries');
const { createSupabaseUserSettingsStore } =
  await import('../src/stores/user-settings');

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
