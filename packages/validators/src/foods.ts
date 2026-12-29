import { z } from 'zod';

/** Matches the `public.food_unit` enum. */
export const FOOD_UNITS = ['g', 'ml', 'piece'] as const;
export const foodUnitSchema = z.enum(FOOD_UNITS, {
  error: 'Choose g, ml or piece.',
});
export type FoodUnit = z.infer<typeof foodUnitSchema>;

/** The nutrients a food can state. Calories are always known; macros may not be. */
export const NUTRIENTS = [
  'caloriesKcal',
  'proteinG',
  'carbsG',
  'fatG',
] as const;
export const nutrientSchema = z.enum(NUTRIENTS);
export type Nutrient = z.infer<typeof nutrientSchema>;

export const FOOD_QUANTITY_MAX = 10_000;

/** An amount of food, as `numeric(8, 2)` stores it: more decimals would be rounded away. */
export const foodQuantitySchema = z
  .number({ error: 'Enter the quantity as a number.' })
  .positive('Enter a quantity above 0.')
  .max(FOOD_QUANTITY_MAX, `Enter ${FOOD_QUANTITY_MAX} or less.`)
  .multipleOf(0.01, 'Use at most 2 decimals.');

const macro = z.number().min(0).max(1000).nullable();

/**
 * A food in the catalogue. Its nutrients are for `servingSize` `servingUnit` (for example
 * 100 g, or 1 piece). A `null` macro is unknown, which is not the same as 0.
 */
export const foodSchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(1).max(120),
  servingSize: foodQuantitySchema,
  servingUnit: foodUnitSchema,
  caloriesKcal: z.number().min(0).max(10_000),
  proteinG: macro,
  carbsG: macro,
  fatG: macro,
});
export type Food = z.infer<typeof foodSchema>;
