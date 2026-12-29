import { Hono } from 'hono';
import {
  dailyNutritionQuerySchema,
  type DailyNutrition,
} from '@dewem/validators';
import { sumNutrition } from '../lib/nutrition';
import { readQuery } from '../lib/validation';
import type { AccountVariables, Authorize } from '../middleware/authorize';
import type { MealEntryStore } from '../stores/meal-entries';

export type NutritionRouteDeps = {
  authorize: Authorize;
  mealEntries: MealEntryStore;
};

/**
 * The signed-in user's nutrition. Mount it at `/v1/me/nutrition`:
 *
 * - `GET /v1/me/nutrition/daily?date=YYYY-MM-DD`
 *
 * Totals are calculated from the saved entries on every read and stored nowhere, so an
 * entry that is added, changed or removed always shows up in the next one.
 */
export function createNutritionRoutes(deps: NutritionRouteDeps) {
  const routes = new Hono<{ Variables: AccountVariables }>();

  routes.get('/daily', deps.authorize(), async (c) => {
    const { date } = readQuery(c, dailyNutritionQuerySchema);
    const entries = await deps.mealEntries.listByDay({
      accessToken: c.get('accessToken'),
      userId: c.get('user').id,
      date,
    });

    c.header('Cache-Control', 'no-store');
    const body: DailyNutrition = {
      date,
      ...sumNutrition(entries),
      // Nothing stores nutrition targets yet. Before filling this in, apply the age rules:
      // minors must not be given restrictive calorie targets (PB-017).
      targets: null,
      entries,
    };
    return c.json(body, 200);
  });

  return routes;
}
