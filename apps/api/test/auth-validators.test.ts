import { describe, expect, it } from 'vitest';
import {
  accountEmailSchema,
  authSessionResponseSchema,
  newPasswordSchema,
  registerSchema,
  signInSchema,
} from '@dewem/validators';

describe('registerSchema', () => {
  const valid = {
    email: 'alex@example.com',
    password: 'correct horse battery',
  };

  it('needs only an email and a password', () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
    expect(
      registerSchema.safeParse({ ...valid, displayName: 'Alex' }).success,
    ).toBe(true);
  });

  it('rejects a blank or overlong display name', () => {
    for (const displayName of ['   ', 'x'.repeat(51)]) {
      expect(registerSchema.safeParse({ ...valid, displayName }).success).toBe(
        false,
      );
    }
  });

  it('rejects any other field', () => {
    expect(
      registerSchema.safeParse({ ...valid, dateOfBirth: '1990-05-17' }).success,
    ).toBe(false);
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
