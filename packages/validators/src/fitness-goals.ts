import { z } from 'zod';

/** Matches the `public.fitness_goal` enum, in its order. */
export const FITNESS_GOALS = [
  'weight_loss',
  'muscle_building',
  'strength',
  'endurance',
  'general_fitness',
  'mobility',
] as const;
export const fitnessGoalSchema = z.enum(FITNESS_GOALS, {
  error: 'Choose a supported fitness goal.',
});
export type FitnessGoal = z.infer<typeof fitnessGoalSchema>;

/** Sorts goals into the canonical order and drops duplicates. */
export const sortFitnessGoals = (goals: readonly FitnessGoal[]) =>
  FITNESS_GOALS.filter((goal) => goals.includes(goal));

/** The signed-in user's fitness goals as the API returns them. */
export const fitnessGoalsSchema = z.object({
  goals: z.array(fitnessGoalSchema),
});
export type FitnessGoals = z.infer<typeof fitnessGoalsSchema>;

/** Replaces the signed-in user's selection: one or more supported goals. */
export const updateFitnessGoalsSchema = z.strictObject({
  goals: z
    .array(fitnessGoalSchema)
    .min(1, 'Choose at least one goal.')
    .max(FITNESS_GOALS.length, `Choose up to ${FITNESS_GOALS.length} goals.`)
    .transform(sortFitnessGoals),
});
export type UpdateFitnessGoalsInput = z.infer<typeof updateFitnessGoalsSchema>;
