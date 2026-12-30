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
  .date({ error: 'Enter the date as YYYY-MM-DD.', abort: true })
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

/** The latest day it can be anywhere on Earth: up to 14 hours ahead of UTC. */
const latestDay = () =>
  new Date(Date.now() + 14 * 60 * 60 * 1000).toISOString().slice(0, 10);

/**
 * Changes to a meal entry. Only these fields can change; anything else, such as `userId`,
 * is refused. The database also checks that the unit is the food's own.
 */
export const updateMealEntrySchema = z
  .strictObject({
    foodId: z.uuid({ error: 'Enter the id of a food.' }),
    quantity: foodQuantitySchema,
    quantityUnit: foodUnitSchema,
    mealType: mealTypeSchema,
    eatenOn: mealDateSchema.refine((date) => date <= latestDay(), {
      error: 'Enter a date that is not in the future.',
    }),
  })
  .partial()
  .refine((changes) => Object.values(changes).some((v) => v !== undefined), {
    error: 'Enter at least one field to change.',
  });
export type UpdateMealEntryInput = z.infer<typeof updateMealEntrySchema>;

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

export const MEAL_HISTORY_PERIODS = ['day', 'week', 'month'] as const;
export const mealHistoryPeriodSchema = z.enum(MEAL_HISTORY_PERIODS, {
  error: 'Choose day, week or month.',
});
export type MealHistoryPeriod = z.infer<typeof mealHistoryPeriodSchema>;

/**
 * `GET /v1/me/nutrition/history`: the day, the week from Monday to Sunday or the calendar
 * month that contains `date`. Without a date, today in the user's own time zone.
 */
export const mealHistoryQuerySchema = z.strictObject({
  period: mealHistoryPeriodSchema.default('day'),
  date: mealDateSchema
    .refine((date) => date <= latestDay(), {
      error: 'Enter a date that is not in the future.',
    })
    .optional(),
});
export type MealHistoryQuery = z.infer<typeof mealHistoryQuerySchema>;

const consumedSchema = dailyNutritionSchema.pick({
  consumed: true,
  incompleteNutrients: true,
});

/** Every day of a period, in order, with its entries. */
export const mealHistorySchema = consumedSchema.extend({
  period: mealHistoryPeriodSchema,
  /** The first and last day of the period, both included. */
  from: z.iso.date(),
  to: z.iso.date(),
  /** The user's time zone, and the day it is there now. */
  timeZone: z.string(),
  today: z.iso.date(),
  /** One item per day, also for days without entries. */
  days: z.array(
    consumedSchema.extend({
      date: z.iso.date(),
      entries: z.array(mealEntrySchema),
    }),
  ),
});
export type MealHistory = z.infer<typeof mealHistorySchema>;
