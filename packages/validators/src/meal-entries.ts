import { z } from 'zod';
import { foodQuantitySchema, foodSchema, foodUnitSchema } from './foods';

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
