import { z } from 'zod';
import { fitnessGoalSchema } from './fitness-goals';

/** Matches the `public.calculation_sex` enum: which variant of the formula to use. */
export const CALCULATION_SEXES = ['female', 'male'] as const;
/** Matches the `public.activity_level` enum, from least to most active. */
export const ACTIVITY_LEVELS = [
  'sedentary',
  'light',
  'moderate',
  'active',
  'very_active',
] as const;

/** Matches the `public.goal_pace` enum: how fast to lose weight or build muscle. */
export const GOAL_PACES = ['gentle', 'standard', 'fast'] as const;
/** Matches the `public.calorie_formula` enum: how the energy at rest was estimated. */
export const CALORIE_FORMULAS = ['mifflin_st_jeor', 'katch_mcardle'] as const;
/** Matches the `public.calorie_limit` enum: why a target follows the goal less than asked. */
export const CALORIE_LIMITS = [
  'underweight',
  'healthy_weight',
  'older_adult',
  'high_weight',
] as const;

/** Nobody younger gets a calorie target. The database enforces the same age. */
export const CALORIE_TARGET_MIN_AGE = 18;

/** The latest day it can be anywhere on Earth: up to 14 hours ahead of UTC. */
const latestDay = () =>
  new Date(Date.now() + 14 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** A number with 1 decimal at most, for example "a height" from 100 to 250 "cm". */
const measure = (name: string, min: number, max: number, unit = '') => {
  const error = `Enter ${name} from ${min} to ${max}${unit && ` ${unit}`}.`;
  return z
    .number({ error })
    .min(min, error)
    .max(max, error)
    .multipleOf(0.1, 'Use at most 1 decimal.');
};

/** What a personal calorie target is based on. `null` means not entered. */
export const calorieInputsSchema = z.object({
  birthDate: z.iso
    .date({ error: 'Enter your birth date as YYYY-MM-DD.', abort: true })
    .refine((date) => date >= '1900-01-01' && date <= latestDay(), {
      error: 'Enter a birth date between 1900-01-01 and today.',
    })
    .nullable(),
  sex: z
    .enum(CALCULATION_SEXES, { error: 'Choose female or male.' })
    .nullable(),
  heightCm: measure('a height', 100, 250, 'cm').nullable(),
  weightKg: measure('a weight', 30, 300, 'kg').nullable(),
  activityLevel: z
    .enum(ACTIVITY_LEVELS, { error: 'Choose your activity level.' })
    .nullable(),
  /**
   * True for anyone who is pregnant or breastfeeding, has or had an eating disorder, or has
   * a condition or takes medicine that affects their diet. Ask it as one question: only the
   * yes or no is stored, never which one it is.
   */
  needsMedicalGuidance: z.boolean({ error: 'Answer yes or no.' }).nullable(),
  /** Optional. Makes the target fit people with more or less muscle than average. */
  bodyFatPercent: measure('a body fat percentage', 5, 60).nullable(),
  /** Optional. `null` counts as `standard`. */
  pace: z
    .enum(GOAL_PACES, { error: 'Choose gentle, standard or fast.' })
    .nullable(),
});
export type CalorieInputs = z.infer<typeof calorieInputsSchema>;

/** Changes to the inputs. Fields left out stay as they are; `null` clears one. */
export const updateCalorieInputsSchema = calorieInputsSchema
  .partial()
  .strict()
  .refine((changes) => Object.values(changes).some((v) => v !== undefined), {
    error: 'Enter at least one field to change.',
  });
export type UpdateCalorieInputs = z.infer<typeof updateCalorieInputsSchema>;

/** Everything a target cannot do without. `goals` are the user's fitness goals. */
export const CALORIE_TARGET_INPUTS = [
  'goals',
  'birthDate',
  'sex',
  'heightCm',
  'weightKg',
  'activityLevel',
  'needsMedicalGuidance',
] as const;

/** A calculated target, with the steps that led to it so the app can explain it. */
export const calorieTargetSchema = z.object({
  caloriesKcal: z.number().int(),
  /** `katch_mcardle` when the body fat percentage is known, otherwise `mifflin_st_jeor`. */
  formula: z.enum(CALORIE_FORMULAS),
  /** Energy used at rest. */
  bmrKcal: z.number().int(),
  /** Energy used in a normal day: at rest, times the activity level. */
  maintenanceKcal: z.number().int(),
  /** What the goals change: below 0 to lose weight, above 0 to build muscle. */
  goalAdjustmentPercent: z.number().int(),
  /** Why the target follows the goal less than the user asked for, or `null`. */
  limitedBy: z.enum(CALORIE_LIMITS).nullable(),
  /** The calculation gave less than the minimum, so the target is the minimum. */
  raisedToMinimum: z.boolean(),
  calculatedAt: z.iso.datetime({ offset: true }),
});
export type CalorieTarget = z.infer<typeof calorieTargetSchema>;

export const calorieTargetStateSchema = z.object({
  /**
   * - `ready`: `target` is set.
   * - `missing_inputs`: ask for the fields in `missingInputs`.
   * - `not_available`: see `notAvailableReason`. More data will not change that.
   */
  status: z.enum(['ready', 'missing_inputs', 'not_available']),
  notAvailableReason: z.enum(['under_18', 'needs_medical_guidance']).nullable(),
  target: calorieTargetSchema.nullable(),
  missingInputs: z.array(z.enum(CALORIE_TARGET_INPUTS)),
  inputs: calorieInputsSchema.extend({ goals: z.array(fitnessGoalSchema) }),
});
export type CalorieTargetState = z.infer<typeof calorieTargetStateSchema>;
