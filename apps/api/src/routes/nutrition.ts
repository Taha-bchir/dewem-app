import { Hono } from 'hono';
import {
  dailyNutritionQuerySchema,
  mealHistoryQuerySchema,
  type DailyNutrition,
  type MealHistory,
} from '@dewem/validators';
import { daysBetween, localDay, periodRange } from '../lib/calendar';
import { sumNutrition } from '../lib/nutrition';
import { readQuery } from '../lib/validation';
import type { AccountVariables, Authorize } from '../middleware/authorize';
import type { CalorieTargetStore } from '../stores/calorie-targets';
import type { MealEntryStore } from '../stores/meal-entries';
import type { UserSettingsStore } from '../stores/user-settings';

export type NutritionRouteDeps = {
  authorize: Authorize;
  mealEntries: MealEntryStore;
  readCalorieTarget: CalorieTargetStore['readTarget'];
  readSettings: UserSettingsStore['read'];
};

/**
 * The signed-in user's nutrition. Mount it at `/v1/me/nutrition`:
 *
 * - `GET /v1/me/nutrition/daily?date=YYYY-MM-DD`
 * - `GET /v1/me/nutrition/history?period=day|week|month&date=YYYY-MM-DD`
 *
 * Totals are calculated from the saved entries on every read and stored nowhere, so an
 * entry that is added, changed or removed always shows up in the next one.
 */
export function createNutritionRoutes(deps: NutritionRouteDeps) {
  const routes = new Hono<{ Variables: AccountVariables }>();

  routes.get('/daily', deps.authorize(), async (c) => {
    const { date } = readQuery(c, dailyNutritionQuerySchema);
    const scope = {
      accessToken: c.get('accessToken'),
      userId: c.get('user').id,
    };
    const [entries, target] = await Promise.all([
      deps.mealEntries.listByDay({ ...scope, date }),
      deps.readCalorieTarget(scope),
    ]);

    c.header('Cache-Control', 'no-store');
    const body: DailyNutrition = {
      date,
      ...sumNutrition(entries),
      // The current target, whichever day is shown. Minors never have one (PB-017), and
      // there are no targets for macros yet.
      targets: target && {
        caloriesKcal: target.caloriesKcal,
        proteinG: null,
        carbsG: null,
        fatG: null,
      },
      entries,
    };
    return c.json(body, 200);
  });

  routes.get('/history', deps.authorize(), async (c) => {
    const { period, date } = readQuery(c, mealHistoryQuerySchema);
    const scope = {
      accessToken: c.get('accessToken'),
      userId: c.get('user').id,
    };
    const { timeZone } = await deps.readSettings(scope);
    const today = localDay(new Date(), timeZone);
    const { from, to } = periodRange(period, date ?? today);
    const entries = await deps.mealEntries.listByRange({ ...scope, from, to });

    c.header('Cache-Control', 'no-store');
    const body: MealHistory = {
      period,
      from,
      to,
      timeZone,
      today,
      ...sumNutrition(entries),
      days: daysBetween(from, to).map((day) => {
        const ofDay = entries.filter((entry) => entry.eatenOn === day);
        return { date: day, ...sumNutrition(ofDay), entries: ofDay };
      }),
    };
    return c.json(body, 200);
  });

  return routes;
}
