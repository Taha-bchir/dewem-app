import { describe, expect, it } from 'vitest';
import { userA } from './auth-helpers';
import { bearer, json, tokens } from './sprint2-helpers';
import { createSprint3TestApp } from './sprint3-helpers';

const url = '/v1/me/settings';

describe('/v1/me/settings', () => {
  it('starts in UTC, then keeps each user’s own time zone', async () => {
    const { app, logger } = createSprint3TestApp();
    const read = async (token: string) => {
      const response = await app.request(url, bearer(token));
      expect(response.headers.get('Cache-Control')).toBe('no-store');
      return response.json();
    };
    expect(await read(tokens.member)).toEqual({ timeZone: 'UTC' });

    const saved = await app.request(
      url,
      json(tokens.member, 'PATCH', { timeZone: 'Europe/Paris' }),
    );
    expect(saved.status).toBe(200);
    expect(await saved.json()).toEqual({ timeZone: 'Europe/Paris' });
    expect(logger.info).toHaveBeenCalledWith(
      'Settings updated',
      expect.objectContaining({ userId: userA.id }),
    );
    expect(await read(tokens.member)).toEqual({ timeZone: 'Europe/Paris' });
    expect(await read(tokens.other)).toEqual({ timeZone: 'UTC' });
  });

  it.each([
    {},
    { timeZone: '' },
    { timeZone: null },
    { timeZone: 'Mars/Olympus' },
    { timeZone: '+02:00' },
    { timeZone: 'Europe/Paris', userId: 'x' },
  ])('refuses %j', async (body) => {
    const { app, settings } = createSprint3TestApp();
    const response = await app.request(url, json(tokens.member, 'PATCH', body));
    expect(response.status).toBe(422);
    expect(settings.store.update).not.toHaveBeenCalled();
  });

  it('requires a signed-in user', async () => {
    const { app } = createSprint3TestApp();
    expect((await app.request(url)).status).toBe(401);
  });
});
