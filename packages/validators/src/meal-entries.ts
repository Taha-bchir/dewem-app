import { z } from 'zod';
import {
  foodQuantitySchema,
  foodSchema,
  foodUnitSchema,
  nutrientSchema,
} from './foods';

/** Matches the `public.meal_type` enum. */
export const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snacks'] as const;
export const mealTypeSchema = z.enum(MEAL_TYPES, {
  error: 'Choose breakfast, lunch, dinner or snacks.',
});
export type MealType = z.infer<typeof mealTypeSchema>;

export const MEAL_DATE_MIN = '2000-01-01';

/** A calendar day as `YYYY-MM-DD`, in the user's own time zone. */
export const mealDateSchema = z.iso
  .date({ error: 'Enter the date as YYYY-MM-DD.' })
  .refine((date) => date >= MEAL_DATE_MIN, {
    error: `Enter a date from ${MEAL_DATE_MIN} on.`,
  });

/** A meal entry: a food and how much of it was consumed, in the food's serving unit. */
export const mealEntrySchema = z.object({
  id: z.uuid(),
  food: foodSchema,
  quantity: foodQuantitySchema,
  quantityUnit: foodUnitSchema,
  mealType: mealTypeSchema,
  eatenOn: mealDateSchema,
  createdAt: z.iso.datetime({ offset: true }),
  updatedAt: z.iso.datetime({ offset: true }),
});
export type MealEntry = z.infer<typeof mealEntrySchema>;

/** `GET /v1/me/nutrition/daily`: the day is required, so the server never guesses a time zone. */
export const dailyNutritionQuerySchema = z.strictObject({
  date: mealDateSchema,
});
export type DailyNutritionQuery = z.infer<typeof dailyNutritionQuerySchema>;

/** Nutrient amounts, rounded to 1 decimal. `null` means not known. */
export const nutrientTotalsSchema = z.object({
  caloriesKcal: z.number().min(0).nullable(),
  proteinG: z.number().min(0).nullable(),
  carbsG: z.number().min(0).nullable(),
  fatG: z.number().min(0).nullable(),
});
export type NutrientTotals = z.infer<typeof nutrientTotalsSchema>;

/** What a user consumed on one day, calculated from their entries on every read. */
export const dailyNutritionSchema = z.object({
  date: mealDateSchema,
  /**
   * The sum of the known values: 0 on a day with no entries, `null` when entries exist but
   * none states the nutrient.
   */
  consumed: nutrientTotalsSchema,
  /** Nutrients that at least one entry does not state, so the real total is higher. */
  incompleteNutrients: z.array(nutrientSchema),
  /** The user's daily targets, never mixed into `consumed`. `null` when none are set. */
  targets: nutrientTotalsSchema.nullable(),
  entries: z.array(mealEntrySchema),
});
export type DailyNutrition = z.infer<typeof dailyNutritionSchema>;
