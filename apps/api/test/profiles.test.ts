import { describe, expect, it } from 'vitest';
import {
  APP_ROLES,
  profileSchema,
  updateProfileSchema,
} from '@dewem/validators';
import { toProfileResponse } from '../src/lib/profiles';

const row = {
  id: '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b',
  display_name: 'Alex',
  status: 'active' as const,
  created_at: '2026-12-07 12:00:00+00',
  updated_at: new Date('2026-12-07T13:30:00Z'),
};

describe('toProfileResponse', () => {
  it('maps snake_case columns to the camelCase contract', () => {
    const profile = toProfileResponse(row, ['member']);

    expect(profile).toEqual({
      id: row.id,
      displayName: 'Alex',
      status: 'active',
      roles: ['member'],
      createdAt: '2026-12-07T12:00:00.000Z',
      updatedAt: '2026-12-07T13:30:00.000Z',
    });
    expect(profileSchema.safeParse(profile).success).toBe(true);
  });

  it('returns roles in a stable order without duplicates', () => {
    expect(
      toProfileResponse(row, ['admin', 'member', 'admin', 'coach']).roles,
    ).toEqual(['member', 'coach', 'admin']);
  });

  it('keeps a missing display name as null', () => {
    expect(
      toProfileResponse({ ...row, display_name: null }, []).displayName,
    ).toBeNull();
  });
});

describe('contract schemas', () => {
  it('lists the same roles as the database enum', () => {
    expect(APP_ROLES).toEqual(['member', 'coach', 'admin']);
  });

  it('applies the same display name rule as the database', () => {
    expect(
      updateProfileSchema.parse({ displayName: '  Alex  ' }).displayName,
    ).toBe('Alex');
    expect(updateProfileSchema.safeParse({ displayName: '   ' }).success).toBe(
      false,
    );
    expect(
      updateProfileSchema.safeParse({ displayName: 'x'.repeat(51) }).success,
    ).toBe(false);
    expect(updateProfileSchema.safeParse({ displayName: null }).success).toBe(
      true,
    );
  });

  it('refuses status and role changes in profile updates', () => {
    expect(
      updateProfileSchema.safeParse({ displayName: 'Alex', roles: ['admin'] })
        .success,
    ).toBe(false);
    expect(
      updateProfileSchema.safeParse({ displayName: 'Alex', status: 'active' })
        .success,
    ).toBe(false);
  });
});
