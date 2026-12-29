import { describe, expect, it } from 'vitest';
import { dailyNutritionSchema, mealEntrySchema } from '@dewem/validators';
import { bearer, json, tokens } from './sprint2-helpers';
import {
  createSprint3TestApp,
  entryIds,
  foods,
  mealEntry,
} from './sprint3-helpers';

const own = `/v1/me/meal-entries/${entryIds.member}`;
const others = `/v1/me/meal-entries/${entryIds.other}`;

function setup() {
  const context = createSprint3TestApp();
  const calories = async (date: string) => {
    const response = await context.app.request(
      `/v1/me/nutrition/daily?date=${date}`,
      bearer(tokens.member),
    );
    return dailyNutritionSchema.parse(await response.json()).consumed
      .caloriesKcal;
  };
  const patch = (path: string, body: unknown) =>
    context.app.request(path, json(tokens.member, 'PATCH', body));
  return { ...context, calories, patch };
}

describe('PATCH /v1/me/meal-entries/:id', () => {
  it('changes the entry, and the day’s totals follow', async () => {
    const { patch, calories } = setup();
    expect(await calories('2026-12-28')).toBe(190);

    const response = await patch(own, { quantity: 100, mealType: 'snacks' });

    expect(response.status).toBe(200);
    expect(mealEntrySchema.parse(await response.json())).toEqual(
      mealEntry({ quantity: 100, mealType: 'snacks' }),
    );
    expect(await calories('2026-12-28')).toBe(380);
  });

  it('moves the calories when the entry moves to another day', async () => {
    const { patch, calories } = setup();
    await patch(own, { eatenOn: '2026-12-27' });
    expect(await calories('2026-12-28')).toBe(0);
    expect(await calories('2026-12-27')).toBe(190);
  });

  it('changes food and unit together, and refuses a mismatched unit', async () => {
    const { patch } = setup();
    const foodId = foods.egg.id;
    expect((await patch(own, { foodId })).status).toBe(422);
    const response = await patch(own, {
      foodId,
      quantity: 2,
      quantityUnit: 'piece',
    });
    expect(await response.json()).toMatchObject({ food: foods.egg });
  });

  it.each([
    ['no fields', {}],
    ['another owner', { quantity: 1, userId: entryIds.other }],
    ['a zero quantity', { quantity: 0 }],
    ['an unsupported unit', { quantityUnit: 'cup' }],
    ['an unknown meal', { mealType: 'brunch' }],
    ['a malformed food id', { foodId: 'oats' }],
    ['a future day', { eatenOn: '9999-01-01' }],
    ['a null field', { quantity: null }],
  ])('refuses %s', async (_, body) => {
    const { patch, meals } = setup();
    const response = await patch(own, body);
    expect(response.status).toBe(422);
    expect(meals.store.update).not.toHaveBeenCalled();
  });
});

describe('DELETE /v1/me/meal-entries/:id', () => {
  it('deletes the entry once, and the day’s totals follow', async () => {
    const { app, calories } = setup();
    const remove = () =>
      app.request(own, bearer(tokens.member, { method: 'DELETE' }));
    expect((await remove()).status).toBe(204);
    expect(await calories('2026-12-28')).toBe(0);
    expect((await remove()).status).toBe(404);
  });
});

describe('access', () => {
  it.each(['PATCH', 'DELETE'])(
    'answers %s on another user’s entry like a missing one',
    async (method) => {
      const { app, meals } = setup();
      const before = structuredClone(meals.rows.get(entryIds.other));
      const send = (path: string) =>
        app.request(path, json(tokens.member, method, { quantity: 9 }));
      const missing = `${own.slice(0, -2)}99`;

      for (const path of [others, missing, '/v1/me/meal-entries/nope']) {
        const response = await send(path);
        expect(response.status).toBe(404);
        expect(await response.json()).toMatchObject({
          error: { code: 'NOT_FOUND' },
        });
      }
      expect(meals.rows.get(entryIds.other)).toEqual(before);
    },
  );

  it.each(['PATCH', 'DELETE'])('requires a sign-in for %s', async (method) => {
    const { app } = setup();
    expect((await app.request(own, { method })).status).toBe(401);
  });
});
