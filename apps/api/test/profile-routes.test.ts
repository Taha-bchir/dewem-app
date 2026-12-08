import { Hono } from 'hono';
import { requestId } from 'hono/request-id';
import { describe, expect, it, vi } from 'vitest';
import { AppError } from '@dewem/utils';
import type { Profile } from '@dewem/validators';
import type { ProfileUpdater } from '../src/auth/profile-store';
import { createAuthorize } from '../src/middleware/authorize';
import { errorHandler, notFoundHandler } from '../src/middleware/error-handler';
import { createProfileRoutes } from '../src/routes/profile';
import {
  NOW_S,
  errorOf,
  fakeVerifier,
  profileFor,
  sessionFor,
  userA,
  userB,
} from './auth-helpers';

const tokenA = sessionFor(userA).accessToken;
const tokenB = sessionFor(userB).accessToken;

function createProfileTestApp() {
  const profiles = new Map<string, Profile>([
    [userA.id, profileFor(userA)],
    [userB.id, { ...profileFor(userB), displayName: 'Sam' }],
  ]);
  // Like row-level security: a token only ever reaches its own user's profile.
  const readProfile = vi.fn(
    async ({ accessToken, userId }: { accessToken: string; userId: string }) =>
      accessToken.includes(userId) ? (profiles.get(userId) ?? null) : null,
  );
  const updateProfile = vi.fn<ProfileUpdater>(
    async ({ accessToken, userId, changes }) => {
      const current = profiles.get(userId);
      if (!current || !accessToken.includes(userId)) return null;
      const updated = { ...current, displayName: changes.displayName };
      profiles.set(userId, updated);
      return updated;
    },
  );
  const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
  const authorize = createAuthorize({
    verifyAccessToken: fakeVerifier({
      [tokenA]: { ...userA, expiresAt: NOW_S + 3600 },
      [tokenB]: { ...userB, expiresAt: NOW_S + 3600 },
    }),
    readProfile,
    logger,
  });

  const app = new Hono();
  app.use('*', requestId());
  app.onError(errorHandler);
  app.notFound(notFoundHandler);
  app.route(
    '/v1/me/profile',
    createProfileRoutes({ authorize, updateProfile, logger }),
  );

  return { app, profiles, updateProfile, logger };
}

const patch = (token: string, body: unknown) => ({
  method: 'PATCH',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(body),
});

describe('GET /v1/me/profile', () => {
  it('returns the caller’s own profile and roles', async () => {
    const { app } = createProfileTestApp();

    const response = await app.request('/v1/me/profile', {
      headers: { Cookie: `dewem_access_token=${tokenA}` },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(profileFor(userA));
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });

  it('returns each user only their own profile', async () => {
    const { app } = createProfileTestApp();

    const response = await app.request('/v1/me/profile', {
      headers: { Authorization: `Bearer ${tokenB}` },
    });

    expect(await response.json()).toMatchObject({
      id: userB.id,
      displayName: 'Sam',
    });
  });

  it('requires a signed-in user', async () => {
    const { app } = createProfileTestApp();

    const response = await app.request('/v1/me/profile');

    expect(response.status).toBe(401);
  });
});

describe('PATCH /v1/me/profile', () => {
  it('updates the display name and returns the profile', async () => {
    const { app, updateProfile, logger } = createProfileTestApp();

    const response = await app.request(
      '/v1/me/profile',
      patch(tokenA, { displayName: '  Alex B  ' }),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      id: userA.id,
      displayName: 'Alex B',
    });
    expect(updateProfile).toHaveBeenCalledWith({
      accessToken: tokenA,
      userId: userA.id,
      changes: { displayName: 'Alex B' },
    });
    expect(logger.info).toHaveBeenCalledWith('Profile updated', {
      requestId: expect.any(String),
      userId: userA.id,
    });
  });

  it('clears the display name with null', async () => {
    const { app } = createProfileTestApp();

    const response = await app.request(
      '/v1/me/profile',
      patch(tokenA, { displayName: null }),
    );

    expect(await response.json()).toMatchObject({ displayName: null });
  });

  it('never touches another user’s profile', async () => {
    const { app, profiles, updateProfile } = createProfileTestApp();

    await app.request(
      '/v1/me/profile',
      patch(tokenB, { displayName: 'Hacked' }),
    );

    // B's token only ever reaches B's own row.
    expect(updateProfile).toHaveBeenCalledWith(
      expect.objectContaining({ userId: userB.id }),
    );
    expect(profiles.get(userA.id)?.displayName).toBe('Alex');
  });

  it('refuses changes to status or roles', async () => {
    const { app, updateProfile } = createProfileTestApp();

    for (const body of [
      { displayName: 'Alex', roles: ['admin'] },
      { status: 'active' },
      { id: userB.id, displayName: 'Alex' },
    ]) {
      const response = await app.request('/v1/me/profile', patch(tokenA, body));
      expect(response.status).toBe(422);
    }
    expect(updateProfile).not.toHaveBeenCalled();
  });

  it('validates the display name', async () => {
    const { app } = createProfileTestApp();

    const blank = await app.request(
      '/v1/me/profile',
      patch(tokenA, { displayName: '   ' }),
    );
    const tooLong = await app.request(
      '/v1/me/profile',
      patch(tokenA, { displayName: 'x'.repeat(51) }),
    );

    expect(blank.status).toBe(422);
    expect((await errorOf(blank)).fields).toEqual([
      { field: 'displayName', message: 'Enter a display name.' },
    ]);
    expect(tooLong.status).toBe(422);
  });

  it('answers NOT_FOUND when the database updated nothing', async () => {
    const { app, updateProfile } = createProfileTestApp();
    updateProfile.mockResolvedValueOnce(null);

    const response = await app.request(
      '/v1/me/profile',
      patch(tokenA, { displayName: 'Alex' }),
    );

    expect(response.status).toBe(404);
  });

  it('passes on database validation errors', async () => {
    const { app, updateProfile } = createProfileTestApp();
    updateProfile.mockRejectedValueOnce(
      new AppError('VALIDATION_FAILED', {
        fields: [
          { field: 'displayName', message: 'Enter a valid display name.' },
        ],
      }),
    );

    const response = await app.request(
      '/v1/me/profile',
      patch(tokenA, { displayName: 'Alex' }),
    );

    expect(response.status).toBe(422);
  });

  it('refuses suspended accounts', async () => {
    const { app, profiles, updateProfile } = createProfileTestApp();
    profiles.set(userA.id, profileFor(userA, 'suspended'));

    const response = await app.request(
      '/v1/me/profile',
      patch(tokenA, { displayName: 'Alex' }),
    );

    expect(response.status).toBe(403);
    expect(updateProfile).not.toHaveBeenCalled();
  });

  it('requires a signed-in user', async () => {
    const { app } = createProfileTestApp();

    const response = await app.request('/v1/me/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'Alex' }),
    });

    expect(response.status).toBe(401);
  });
});
