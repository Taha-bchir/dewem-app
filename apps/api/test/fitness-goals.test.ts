import { describe, expect, it } from 'vitest';
import { updateFitnessGoalsSchema } from '@dewem/validators';
import { errorOf, userA, userB } from './auth-helpers';
import { bearer, createSprint2TestApp, json, tokens } from './sprint2-helpers';

describe('updateFitnessGoalsSchema', () => {
  it('accepts supported goals and returns them deduplicated in canonical order', () => {
    expect(
      updateFitnessGoalsSchema.parse({
        goals: ['mobility', 'strength', 'mobility'],
      }),
    ).toEqual({ goals: ['strength', 'mobility'] });
  });

  it('refuses unsupported goals, an empty selection and unknown fields', () => {
    expect(
      updateFitnessGoalsSchema.safeParse({ goals: ['flying'] }).success,
    ).toBe(false);
    expect(updateFitnessGoalsSchema.safeParse({ goals: [] }).success).toBe(
      false,
    );
    expect(
      updateFitnessGoalsSchema.safeParse({
        goals: ['strength'],
        userId: userB.id,
      }).success,
    ).toBe(false);
  });
});

describe('/v1/me/fitness-goals', () => {
  it('saves the caller’s goals and returns them on the next read', async () => {
    const { app, goals, logger } = createSprint2TestApp();

    const saved = await app.request(
      '/v1/me/fitness-goals',
      json(tokens.member, 'PUT', { goals: ['endurance', 'weight_loss'] }),
    );
    expect(saved.status).toBe(200);
    expect(await saved.json()).toEqual({ goals: ['weight_loss', 'endurance'] });
    expect(goals.store.replace).toHaveBeenCalledWith({
      accessToken: tokens.member,
      userId: userA.id,
      goals: ['weight_loss', 'endurance'],
    });
    expect(logger.info).toHaveBeenCalledWith(
      'Fitness goals updated',
      expect.objectContaining({ userId: userA.id }),
    );

    const read = await app.request(
      '/v1/me/fitness-goals',
      bearer(tokens.member),
    );
    expect(read.status).toBe(200);
    expect(read.headers.get('Cache-Control')).toBe('no-store');
    expect(await read.json()).toEqual({ goals: ['weight_loss', 'endurance'] });
  });

  it('returns an empty list before any goal is saved', async () => {
    const { app } = createSprint2TestApp();

    const response = await app.request(
      '/v1/me/fitness-goals',
      bearer(tokens.member),
    );

    expect(await response.json()).toEqual({ goals: [] });
  });

  it('keeps each account’s goals separate', async () => {
    const { app } = createSprint2TestApp();
    await app.request(
      '/v1/me/fitness-goals',
      json(tokens.member, 'PUT', { goals: ['strength'] }),
    );

    const other = await app.request(
      '/v1/me/fitness-goals',
      bearer(tokens.other),
    );

    expect(await other.json()).toEqual({ goals: [] });
  });

  it('answers 422 with field errors for unsupported goals', async () => {
    const { app, goals } = createSprint2TestApp();

    const response = await app.request(
      '/v1/me/fitness-goals',
      json(tokens.member, 'PUT', { goals: ['strength', 'teleportation'] }),
    );

    expect(response.status).toBe(422);
    expect((await errorOf(response)).fields).toEqual([
      { field: 'goals.1', message: 'Choose a supported fitness goal.' },
    ]);
    expect(goals.store.replace).not.toHaveBeenCalled();
  });

  it('requires a signed-in user', async () => {
    const { app } = createSprint2TestApp();

    const response = await app.request('/v1/me/fitness-goals');

    expect(response.status).toBe(401);
  });
});
