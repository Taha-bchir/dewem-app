import {
  NUTRIENTS,
  type DailyNutrition,
  type MealEntry,
  type NutrientTotals,
} from '@dewem/validators';

/** Adding many decimals leaves noise such as 0.30000000000000004; it ends here. */
const round = (value: number) => Math.round((value + Number.EPSILON) * 10) / 10;

/**
 * Adds up what was consumed. Unknown nutrients are never counted as 0 silently: they are
 * listed in `incompleteNutrients`, and a nutrient that no entry states is `null`.
 */
export function sumNutrition(
  entries: readonly MealEntry[],
): Pick<DailyNutrition, 'consumed' | 'incompleteNutrients'> {
  const consumed: NutrientTotals = {
    caloriesKcal: null,
    proteinG: null,
    carbsG: null,
    fatG: null,
  };
  const incompleteNutrients: DailyNutrition['incompleteNutrients'] = [];

  for (const nutrient of NUTRIENTS) {
    const amounts = entries.flatMap(({ food, quantity }) => {
      const perServing = food[nutrient];
      return perServing === null
        ? []
        : [(perServing * quantity) / food.servingSize];
    });
    if (amounts.length < entries.length) incompleteNutrients.push(nutrient);
    if (amounts.length > 0 || entries.length === 0) {
      consumed[nutrient] = round(amounts.reduce((sum, n) => sum + n, 0));
    }
  }
  return { consumed, incompleteNutrients };
}
