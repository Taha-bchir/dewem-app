import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '@dewem/utils';

// A fake Supabase client that records which tables are queried and how.
type Result = { data: unknown; error: unknown };
const results: Record<string, Result> = {};
type Query = {
  table: string;
  update?: unknown;
  filters: [string, unknown][];
};
const queries: Query[] = [];

function queryBuilder(table: string) {
  const query: Query = { table, filters: [] };
  queries.push(query);
  const key = () => (query.update ? `${table}:update` : table);
  const builder = {
    select: () => builder,
    update: (values: unknown) => {
      query.update = values;
      return builder;
    },
    eq: (column: string, value: unknown) => {
      query.filters.push([column, value]);
      return builder;
    },
    maybeSingle: () => Promise.resolve(results[key()]),
    then: (resolve: (value: Result) => unknown) => resolve(results[key()]!),
  };
  return builder;
}

const createContextClient = vi.fn<
  (options: unknown) => { from: typeof queryBuilder }
>(() => ({ from: queryBuilder }));

vi.mock('@supabase/server/core', () => ({
  createContextClient: (options: unknown) => createContextClient(options),
}));

const { createSupabaseProfileStore } =
  await import('../src/auth/profile-store');

const config = {
  url: 'https://project.supabase.co',
  publishableKey: 'sb_publishable_test',
};
const userId = '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b';
const row = {
  id: userId,
  display_name: 'Alex',
  status: 'active',
  created_at: '2026-12-07T10:00:00+00:00',
  updated_at: '2026-12-07T10:00:00+00:00',
};

beforeEach(() => {
  vi.clearAllMocks();
  queries.length = 0;
  results.profiles = { data: row, error: null };
  results['profiles:update'] = {
    data: {
      ...row,
      display_name: 'Sam',
      updated_at: '2026-12-07T11:00:00+00:00',
    },
    error: null,
  };
  results.user_roles = {
    data: [{ role: 'admin' }, { role: 'member' }],
    error: null,
  };
});

describe('read', () => {
  it('queries as the user, so row-level security applies', async () => {
    await createSupabaseProfileStore(config).read({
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
    const profile = await createSupabaseProfileStore(config).read({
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
      await createSupabaseProfileStore(config).read({
        accessToken: 't',
        userId,
      }),
    ).toBeNull();
  });

  it('fails without exposing database errors', async () => {
    results.user_roles = {
      data: null,
      error: { message: 'relation does not exist' },
    };

    await expect(
      createSupabaseProfileStore(config).read({ accessToken: 't', userId }),
    ).rejects.toMatchObject({ code: 'INTERNAL_ERROR' });
  });

  it('is unavailable when Supabase is not configured', async () => {
    await expect(
      createSupabaseProfileStore({}).read({ accessToken: 't', userId }),
    ).rejects.toBeInstanceOf(AppError);
    expect(createContextClient).not.toHaveBeenCalled();
  });
});

describe('update', () => {
  it('changes only the display name of the caller’s own row, as the caller', async () => {
    const profile = await createSupabaseProfileStore(config).update({
      accessToken: 'user-token',
      userId,
      changes: { displayName: 'Sam' },
    });

    expect(createContextClient).toHaveBeenCalledWith(
      expect.objectContaining({ auth: { token: 'user-token' } }),
    );
    expect(queries[0]).toEqual({
      table: 'profiles',
      update: { display_name: 'Sam' },
      filters: [['id', userId]],
    });
    expect(profile).toMatchObject({
      displayName: 'Sam',
      roles: ['member', 'admin'],
      updatedAt: '2026-12-07T11:00:00.000Z',
    });
  });

  it('clears the display name with null', async () => {
    await createSupabaseProfileStore(config).update({
      accessToken: 't',
      userId,
      changes: { displayName: null },
    });

    expect(queries[0]?.update).toEqual({ display_name: null });
  });

  it('returns null when no row could be updated', async () => {
    results['profiles:update'] = { data: null, error: null };

    expect(
      await createSupabaseProfileStore(config).update({
        accessToken: 't',
        userId,
        changes: { displayName: 'Sam' },
      }),
    ).toBeNull();
  });

  it('reports a name the database refuses on the displayName field', async () => {
    results['profiles:update'] = {
      data: null,
      error: { code: '23514', message: 'violates check constraint' },
    };

    await expect(
      createSupabaseProfileStore(config).update({
        accessToken: 't',
        userId,
        changes: { displayName: 'x' },
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
      fields: [
        { field: 'displayName', message: 'Enter a valid display name.' },
      ],
    });
  });

  it('hides other database errors', async () => {
    results['profiles:update'] = {
      data: null,
      error: { code: '42501', message: 'permission denied for table profiles' },
    };

    await expect(
      createSupabaseProfileStore(config).update({
        accessToken: 't',
        userId,
        changes: { displayName: 'Sam' },
      }),
    ).rejects.toMatchObject({ code: 'INTERNAL_ERROR' });
  });
});
