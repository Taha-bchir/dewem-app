import { describe, expect, it } from 'vitest';
import {
  accountEmailSchema,
  ageOn,
  authSessionResponseSchema,
  newPasswordSchema,
  registerSchema,
  signInSchema,
} from '@dewem/validators';

describe('ageOn', () => {
  const on = (date: string) => new Date(`${date}T12:00:00Z`);

  it('counts whole years', () => {
    expect(ageOn('2013-06-15', on('2026-06-14'))).toBe(12);
    expect(ageOn('2013-06-15', on('2026-06-15'))).toBe(13);
    expect(ageOn('2013-06-15', on('2026-12-31'))).toBe(13);
  });

  it('treats a 29 February birthday as reached on 1 March in other years', () => {
    expect(ageOn('2012-02-29', on('2025-02-28'))).toBe(12);
    expect(ageOn('2012-02-29', on('2025-03-01'))).toBe(13);
    expect(ageOn('2012-02-29', on('2024-02-29'))).toBe(12);
  });

  it('is negative for dates in the future', () => {
    expect(ageOn('2030-01-01', on('2026-12-07'))).toBeLessThan(0);
  });
});

describe('registerSchema', () => {
  const valid = {
    email: 'alex@example.com',
    password: 'correct horse battery',
    dateOfBirth: '1990-05-17',
  };

  it('makes the display name optional', () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects impossible and future dates of birth', () => {
    for (const dateOfBirth of ['1990-02-30', '2999-01-01', '1800-01-01']) {
      expect(registerSchema.safeParse({ ...valid, dateOfBirth }).success).toBe(
        false,
      );
    }
  });
});

describe('accountEmailSchema', () => {
  it('trims and lowercases', () => {
    expect(accountEmailSchema.parse('  Alex@Example.COM ')).toBe(
      'alex@example.com',
    );
  });

  it('rejects invalid addresses', () => {
    expect(accountEmailSchema.safeParse('alex@').success).toBe(false);
  });
});

describe('newPasswordSchema', () => {
  it('needs 8 to 72 characters', () => {
    expect(newPasswordSchema.safeParse('1234567').success).toBe(false);
    expect(newPasswordSchema.safeParse('12345678').success).toBe(true);
    expect(newPasswordSchema.safeParse('x'.repeat(72)).success).toBe(true);
    expect(newPasswordSchema.safeParse('x'.repeat(73)).success).toBe(false);
  });
});

describe('signInSchema', () => {
  it('accepts short passwords from before the current rules', () => {
    expect(
      signInSchema.safeParse({ email: 'a@example.com', password: 'old' })
        .success,
    ).toBe(true);
  });
});

describe('authSessionResponseSchema', () => {
  it('describes what the auth endpoints return', () => {
    expect(
      authSessionResponseSchema.safeParse({
        user: {
          id: '6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b',
          email: 'a@example.com',
        },
        profile: null,
        session: { expiresAt: '2026-12-07T13:00:00.000Z' },
      }).success,
    ).toBe(true);
  });
});
