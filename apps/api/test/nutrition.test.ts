import { describe, expect, it } from 'vitest';
import { dailyNutritionSchema } from '@dewem/validators';
import { sumNutrition } from '../src/lib/nutrition';
import { userA } from './auth-helpers';
import { bearer, tokens } from './sprint2-helpers';
import { createSprint3TestApp, foods, mealEntry } from './sprint3-helpers';

describe('sumNutrition', () => {
  it('scales each food from its serving to the quantity consumed', () => {
    const result = sumNutrition([
      mealEntry({ food: foods.oats, quantity: 50 }),
      mealEntry({ food: foods.egg, quantity: 2, quantityUnit: 'piece' }),
    ]);
    expect(result).toEqual({
      consumed: { caloriesKcal: 346, proteinG: 19.1, carbsG: 35.2, fatG: 13.9 },
      incompleteNutrients: [],
    });
  });

  it('sums the known values and names the nutrients that are incomplete', () => {
    const result = sumNutrition([
      mealEntry({ food: foods.oats, quantity: 100 }),
      mealEntry({ food: foods.soup, quantity: 500, quantityUnit: 'ml' }),
    ]);
    expect(result).toEqual({
      consumed: { caloriesKcal: 620, proteinG: 21, carbsG: 68, fatG: 6.5 },
      incompleteNutrients: ['carbsG', 'fatG'],
    });
  });

  it('reports a nutrient no entry states as null, not 0', () => {
    const { consumed } = sumNutrition([
      mealEntry({ food: foods.soup, quantity: 250, quantityUnit: 'ml' }),
    ]);
    expect(consumed).toMatchObject({ caloriesKcal: 120, carbsG: null });
  });

  it('is all 0 without entries, and rounds away decimal noise', () => {
    expect(sumNutrition([])).toEqual({
      consumed: { caloriesKcal: 0, proteinG: 0, carbsG: 0, fatG: 0 },
      incompleteNutrients: [],
    });
    const food = { ...foods.egg, proteinG: 0.1 };
    const entry = mealEntry({ food, quantity: 1, quantityUnit: 'piece' });
    expect(sumNutrition([entry, entry, entry]).consumed.proteinG).toBe(0.3);
  });
});

describe('GET /v1/me/nutrition/daily', () => {
  const url = '/v1/me/nutrition/daily';

  it('returns only the caller’s day, with consumed apart from targets', async () => {
    const { app } = createSprint3TestApp();
    const response = await app.request(
      `${url}?date=2026-12-28`,
      bearer(tokens.member),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    const body = dailyNutritionSchema.parse(await response.json());
    expect(body.consumed.caloriesKcal).toBe(190);
    expect(body.targets).toBeNull();
    expect(body.entries).toEqual([mealEntry()]);
  });

  it('includes an entry added since the last read', async () => {
    const { app, meals } = createSprint3TestApp();
    const read = async () => {
      const response = await app.request(
        `${url}?date=2026-12-28`,
        bearer(tokens.member),
      );
      return dailyNutritionSchema.parse(await response.json()).consumed;
    };
    expect((await read()).caloriesKcal).toBe(190);
    meals.add(
      userA.id,
      mealEntry({
        id: '00000000-0000-4000-8000-0000000000e9',
        food: foods.egg,
        quantity: 1,
        quantityUnit: 'piece',
      }),
    );
    expect((await read()).caloriesKcal).toBe(268);
  });

  it('answers zeros for a day without entries', async () => {
    const { app } = createSprint3TestApp();
    const response = await app.request(
      `${url}?date=2026-12-27`,
      bearer(tokens.member),
    );
    expect(await response.json()).toMatchObject({
      consumed: { caloriesKcal: 0, proteinG: 0, carbsG: 0, fatG: 0 },
      entries: [],
    });
  });

  it.each(['', '?date=', '?date=2026-02-30', '?date=2026-12-28&userId=x'])(
    'refuses query "%s"',
    async (query) => {
      const { app, meals } = createSprint3TestApp();
      const response = await app.request(url + query, bearer(tokens.member));
      expect(response.status).toBe(422);
      expect(meals.store.listByDay).not.toHaveBeenCalled();
    },
  );

  it('requires a signed-in user', async () => {
    const { app } = createSprint3TestApp();
    const response = await app.request(`${url}?date=2026-12-28`);
    expect(response.status).toBe(401);
  });
});
