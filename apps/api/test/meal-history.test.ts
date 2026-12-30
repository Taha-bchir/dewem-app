import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mealHistorySchema } from '@dewem/validators';
import { errorOf, userA } from './auth-helpers';
import { bearer, tokens } from './sprint2-helpers';
import { createSprint3TestApp, foods, mealEntry } from './sprint3-helpers';

const url = '/v1/me/nutrition/history';
const id = (n: number) => `00000000-0000-4000-8000-0000000001${n}0`;

beforeEach(() => {
  // Already the 30th in Paris, still the 29th in UTC.
  vi.useFakeTimers({ now: new Date('2026-12-29T23:30:00Z'), toFake: ['Date'] });
});
afterEach(() => {
  vi.useRealTimers();
});

/** The helper's own entry is 190 kcal of oats on Monday 2026-12-28. */
function setUp() {
  const test = createSprint3TestApp();
  const add = (n: number, eatenOn: string, createdAt: string) =>
    test.meals.add(
      userA.id,
      mealEntry({
        id: id(n),
        food: foods.soup,
        quantity: 250,
        quantityUnit: 'ml',
        eatenOn,
        createdAt,
      }),
    );
  add(1, '2026-12-28', '2026-12-28T07:00:00.000Z');
  add(2, '2026-12-27', '2026-12-29T09:00:00.000Z'); // the Sunday before
  add(3, '2026-11-30', '2026-11-30T09:00:00.000Z');
  const read = async (query = '') => {
    const response = await test.app.request(url + query, bearer(tokens.member));
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    return mealHistorySchema.parse(await response.json());
  };
  return { ...test, read };
}

describe('GET /v1/me/nutrition/history', () => {
  it('answers a week: every day in order, with totals per day and for the week', async () => {
    const body = await setUp().read('?period=week&date=2026-12-30');

    expect(body).toMatchObject({
      period: 'week',
      from: '2026-12-28',
      to: '2027-01-03',
      consumed: { caloriesKcal: 310, proteinG: 10.5, carbsG: 34, fatG: 3.3 },
      incompleteNutrients: ['carbsG', 'fatG'],
    });
    expect(body.days).toHaveLength(7);
    // Within a day, the entry logged first comes first.
    expect(body.days[0]!.entries.map((entry) => entry.id)).toEqual([
      id(1),
      mealEntry().id,
    ]);
    expect(body.days[0]!.consumed.caloriesKcal).toBe(310);
    expect(body.days[1]).toEqual({
      date: '2026-12-29',
      consumed: { caloriesKcal: 0, proteinG: 0, carbsG: 0, fatG: 0 },
      incompleteNutrients: [],
      entries: [],
    });
  });

  it('answers a calendar month without its neighbours', async () => {
    const body = await setUp().read('?period=month&date=2026-12-05');
    expect(body).toMatchObject({ from: '2026-12-01', to: '2026-12-31' });
    expect(body.days).toHaveLength(31);
    expect(body.days.flatMap((day) => day.entries)).toHaveLength(3);
  });

  it('starts from today in the user’s own time zone', async () => {
    const { read, settings } = setUp();
    expect(await read()).toMatchObject({
      period: 'day',
      timeZone: 'UTC',
      today: '2026-12-29',
      from: '2026-12-29',
      to: '2026-12-29',
    });
    settings.settings.set(userA.id, { timeZone: 'Europe/Paris' });
    expect(await read()).toMatchObject({
      timeZone: 'Europe/Paris',
      today: '2026-12-30',
      from: '2026-12-30',
    });
  });

  it('never includes another user’s entries', async () => {
    const { app } = setUp();
    const response = await app.request(
      `${url}?period=month&date=2026-12-28`,
      bearer(tokens.other),
    );
    const body = mealHistorySchema.parse(await response.json());
    expect(body.consumed.caloriesKcal).toBe(156);
    expect(body.days.flatMap((day) => day.entries)).toHaveLength(1);
  });

  it.each([
    '?period=year',
    '?date=2026-02-30',
    '?date=2027-01-15',
    '?date=1999-12-31',
    '?userId=x',
  ])('refuses query "%s"', async (query) => {
    const { app, meals } = setUp();
    const response = await app.request(url + query, bearer(tokens.member));
    expect(response.status).toBe(422);
    expect(meals.store.listByRange).not.toHaveBeenCalled();
  });

  it('explains a wrong date once', async () => {
    const response = await setUp().app.request(
      `${url}?date=tomorrow`,
      bearer(tokens.member),
    );
    expect((await errorOf(response)).fields).toEqual([
      { field: 'date', message: 'Enter the date as YYYY-MM-DD.' },
    ]);
  });

  it('requires a signed-in user', async () => {
    expect((await setUp().app.request(url)).status).toBe(401);
  });
});
