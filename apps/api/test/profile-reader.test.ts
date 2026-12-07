import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '@dewem/utils';

// A fake Supabase client that records which tables are queried and how.
type Result = { data: unknown; error: unknown };
const results: Record<string, Result> = {};
const queries: { table: string; filters: [string, unknown][] }[] = [];

function queryBuilder(table: string) {
  const query = { table, filters: [] as [string, unknown][] };
  queries.push(query);
  const builder = {
    select: () => builder,
    eq: (column: string, value: unknown) => {
      query.filters.push([column, value]);
      return builder;
    },
    maybeSingle: () => Promise.resolve(results[table]),
    then: (resolve: (value: Result) => unknown) => resolve(results[table]!),
  };
  return builder;
}

const createContextClient = vi.fn<
  (options: unknown) => { from: typeof queryBuilder }
>(() => ({ from: queryBuilder }));

vi.mock('@supabase/server/core', () => ({
  createContextClient: (options: unknown) => createContextClient(options),
}));

const { createSupabaseProfileReader } =
  await import('../src/auth/profile-reader');

const config = {
  url: 'https://project.supabase.co',
  publishableKey: 'sb_publishable_test',
};
const userId = '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b';

beforeEach(() => {
  vi.clearAllMocks();
  queries.length = 0;
  results.profiles = {
    data: {
      id: userId,
      display_name: 'Alex',
      status: 'active',
      created_at: '2026-12-07T10:00:00+00:00',
      updated_at: '2026-12-07T10:00:00+00:00',
    },
    error: null,
  };
  results.user_roles = {
    data: [{ role: 'admin' }, { role: 'member' }],
    error: null,
  };
});

describe('createSupabaseProfileReader', () => {
  it('queries as the user, so row-level security applies', async () => {
    await createSupabaseProfileReader(config)({
      accessToken: 'user-token',
      userId,
    });

    expect(createContextClient).toHaveBeenCalledWith({
      auth: { token: 'user-token' },
      env: {
        url: config.url,
        publishableKeys: { default: 'sb_publishable_test' },
      },
    });
    expect(queries).toEqual([
      { table: 'profiles', filters: [['id', userId]] },
      { table: 'user_roles', filters: [['user_id', userId]] },
    ]);
  });

  it('returns the profile in the API contract shape', async () => {
    const profile = await createSupabaseProfileReader(config)({
      accessToken: 'user-token',
      userId,
    });

    expect(profile).toEqual({
      id: userId,
      displayName: 'Alex',
      status: 'active',
      roles: ['member', 'admin'],
      createdAt: '2026-12-07T10:00:00.000Z',
      updatedAt: '2026-12-07T10:00:00.000Z',
    });
  });

  it('returns null when row-level security hides the profile', async () => {
    results.profiles = { data: null, error: null };

    expect(
      await createSupabaseProfileReader(config)({ accessToken: 't', userId }),
    ).toBeNull();
  });

  it('fails without exposing database errors', async () => {
    results.user_roles = {
      data: null,
      error: { message: 'relation does not exist' },
    };

    await expect(
      createSupabaseProfileReader(config)({ accessToken: 't', userId }),
    ).rejects.toMatchObject({ code: 'INTERNAL_ERROR' });
  });

  it('is unavailable when Supabase is not configured', async () => {
    await expect(
      createSupabaseProfileReader({})({ accessToken: 't', userId }),
    ).rejects.toBeInstanceOf(AppError);
    expect(createContextClient).not.toHaveBeenCalled();
  });
});
