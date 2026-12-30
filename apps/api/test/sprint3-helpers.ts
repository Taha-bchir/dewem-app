import { vi } from 'vitest';
import { validationError } from '@dewem/utils';
import type {
  CalorieInputs,
  CalorieTarget,
  Food,
  MealEntry,
} from '@dewem/validators';
import { createCalorieTargetRoutes } from '../src/routes/calorie-target';
import { createMealEntryRoutes } from '../src/routes/meal-entries';
import { createNutritionRoutes } from '../src/routes/nutrition';
import { createSettingsRoutes } from '../src/routes/settings';
import type { CalorieTargetStore } from '../src/stores/calorie-targets';
import type { MealEntryStore } from '../src/stores/meal-entries';
import { userA, userB } from './auth-helpers';
import { createSprint2TestApp } from './sprint2-helpers';

const id = (suffix: string) =>
  `00000000-0000-4000-8000-${suffix.padStart(12, '0')}`;

export const foods = {
  oats: {
    id: id('f1'),
    name: 'Oats',
    servingSize: 100,
    servingUnit: 'g',
    caloriesKcal: 380,
    proteinG: 13,
    carbsG: 68,
    fatG: 6.5,
  },
  egg: {
    id: id('f2'),
    name: 'Egg',
    servingSize: 1,
    servingUnit: 'piece',
    caloriesKcal: 78,
    proteinG: 6.3,
    carbsG: 0.6,
    fatG: 5.3,
  },
  /** Only its calories and protein are known. */
  soup: {
    id: id('f3'),
    name: 'Soup',
    servingSize: 250,
    servingUnit: 'ml',
    caloriesKcal: 120,
    proteinG: 4,
    carbsG: null,
    fatG: null,
  },
} satisfies Record<string, Food>;

export const entryIds = { member: id('e1'), other: id('e2') };

export const mealEntry = (overrides: Partial<MealEntry> = {}): MealEntry => ({
  id: entryIds.member,
  food: foods.oats,
  quantity: 50,
  quantityUnit: 'g',
  mealType: 'breakfast',
  eatenOn: '2026-12-28',
  createdAt: '2026-12-28T08:00:00.000Z',
  updatedAt: '2026-12-28T08:00:00.000Z',
  ...overrides,
});

/** Meal entries kept per user, as row-level security would scope them. */
export function createMemoryMealEntryStore() {
  const rows = new Map<string, { userId: string; entry: MealEntry }>();
  const add = (userId: string, entry: MealEntry) =>
    rows.set(entry.id, { userId, entry });

  const store: MealEntryStore = {
    listByDay: vi.fn(async ({ userId, date }) =>
      [...rows.values()]
        .filter((row) => row.userId === userId && row.entry.eatenOn === date)
        .map((row) => row.entry),
    ),
    listByRange: vi.fn(async ({ userId, from, to }) =>
      [...rows.values()]
        .filter((row) => row.userId === userId)
        .map((row) => row.entry)
        .filter((entry) => entry.eatenOn >= from && entry.eatenOn <= to)
        .sort((a, b) =>
          `${a.eatenOn}${a.createdAt}`.localeCompare(
            `${b.eatenOn}${b.createdAt}`,
          ),
        ),
    ),
    update: vi.fn(async ({ userId, id, changes }) => {
      const row = rows.get(id);
      if (!row || row.userId !== userId) return null;
      const { foodId, ...fields } = changes;
      const food = foodId
        ? Object.values(foods).find((item) => item.id === foodId)
        : row.entry.food;
      if (!food) throw validationError([{ path: ['foodId'], message: '' }]);
      const entry = { ...row.entry, ...fields, food };
      if (entry.quantityUnit !== food.servingUnit) {
        throw validationError([{ path: ['quantityUnit'], message: '' }]);
      }
      rows.set(id, { userId, entry });
      return entry;
    }),
    remove: vi.fn(async ({ userId, id }) =>
      rows.get(id)?.userId === userId ? rows.delete(id) : false,
    ),
  };
  return { store, rows, add };
}

export const noInputs: CalorieInputs = {
  birthDate: null,
  sex: null,
  heightCm: null,
  weightKg: null,
  activityLevel: null,
  needsMedicalGuidance: null,
  bodyFatPercent: null,
  pace: null,
};

/**
 * Body data kept per user, and the targets the database would have calculated. The rules
 * themselves are checked in supabase/tests.
 */
export function createMemoryCalorieTargetStore() {
  const inputs = new Map<string, CalorieInputs>();
  const targets = new Map<string, CalorieTarget>();
  const store: CalorieTargetStore = {
    readInputs: vi.fn(async ({ userId }) => inputs.get(userId) ?? noInputs),
    saveInputs: vi.fn(async ({ userId, changes }) => {
      const saved = { ...(inputs.get(userId) ?? noInputs), ...changes };
      inputs.set(userId, saved);
      return saved;
    }),
    readTarget: vi.fn(async ({ userId }) => targets.get(userId) ?? null),
  };
  return { store, inputs, targets };
}

/** The Sprint 2 test app plus the Sprint 3 routes, with one entry for each of two users. */
export function createSprint3TestApp() {
  const base = createSprint2TestApp();
  const meals = createMemoryMealEntryStore();
  const calories = createMemoryCalorieTargetStore();
  meals.add(userA.id, mealEntry());
  meals.add(
    userB.id,
    mealEntry({
      id: entryIds.other,
      food: foods.egg,
      quantityUnit: 'piece',
      quantity: 2,
    }),
  );

  base.app.route(
    '/v1/me/meal-entries',
    createMealEntryRoutes({
      authorize: base.authorize,
      mealEntries: meals.store,
      logger: base.logger,
    }),
  );
  base.app.route(
    '/v1/me/nutrition',
    createNutritionRoutes({
      authorize: base.authorize,
      mealEntries: meals.store,
      readCalorieTarget: calories.store.readTarget,
      readSettings: base.settings.store.read,
    }),
  );
  base.app.route(
    '/v1/me/settings',
    createSettingsRoutes({
      authorize: base.authorize,
      settings: base.settings.store,
      logger: base.logger,
    }),
  );
  base.app.route(
    '/v1/me/calorie-target',
    createCalorieTargetRoutes({
      authorize: base.authorize,
      calorieTargets: calories.store,
      readFitnessGoals: base.goals.store.read,
      logger: base.logger,
    }),
  );
  return { ...base, meals, calories };
}
