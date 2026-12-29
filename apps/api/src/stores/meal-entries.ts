import type { Tables } from '@dewem/database/types';
import type { MealEntry } from '@dewem/validators';
import {
  createUserClientFactory,
  databaseError,
  type SupabaseConfig,
  type UserScope,
} from '../lib/supabase';

export type MealEntryStore = {
  /** All of the caller's entries for one day (`YYYY-MM-DD`), oldest first. */
  listByDay(scope: UserScope & { date: string }): Promise<MealEntry[]>;
};

type MealEntryRow = Pick<
  Tables<'meal_entries'>,
  | 'id'
  | 'quantity'
  | 'quantity_unit'
  | 'meal_type'
  | 'eaten_on'
  | 'created_at'
  | 'updated_at'
> & {
  food: Pick<
    Tables<'foods'>,
    | 'id'
    | 'name'
    | 'serving_size'
    | 'serving_unit'
    | 'calories_kcal'
    | 'protein_g'
    | 'carbs_g'
    | 'fat_g'
  >;
};

const ENTRY_COLUMNS =
  'id, quantity, quantity_unit, meal_type, eaten_on, created_at, updated_at, food:foods!inner(id, name, serving_size, serving_unit, calories_kcal, protein_g, carbs_g, fat_g)';

const toIso = (value: string) => new Date(value).toISOString();

function toMealEntry(row: MealEntryRow): MealEntry {
  return {
    id: row.id,
    food: {
      id: row.food.id,
      name: row.food.name,
      servingSize: row.food.serving_size,
      servingUnit: row.food.serving_unit,
      caloriesKcal: row.food.calories_kcal,
      proteinG: row.food.protein_g,
      carbsG: row.food.carbs_g,
      fatG: row.food.fat_g,
    },
    quantity: row.quantity,
    quantityUnit: row.quantity_unit,
    mealType: row.meal_type,
    eatenOn: row.eaten_on,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

/**
 * Meal entries, queried as the signed-in user. Row-level security limits every query to
 * the caller's own rows; the user id is also passed explicitly so the queries stay correct
 * on their own.
 */
export function createSupabaseMealEntryStore(
  config: SupabaseConfig,
): MealEntryStore {
  const asUser = createUserClientFactory(config);

  return {
    async listByDay({ accessToken, userId, date }) {
      const client = asUser(accessToken);
      const rows: MealEntryRow[] = [];

      // Supabase caps the rows of one response. Read on until the day is complete, so a
      // total is never calculated from part of it.
      for (;;) {
        const { data, error, count } = await client
          .from('meal_entries')
          .select(ENTRY_COLUMNS, { count: 'exact' })
          .eq('user_id', userId)
          .eq('eaten_on', date)
          .order('created_at', { ascending: true })
          .order('id', { ascending: true })
          .range(rows.length, rows.length + 999);
        if (error) {
          // Entries removed between two reads: there is nothing past the last row.
          if (error.code === 'PGRST103') break;
          throw databaseError(error);
        }
        rows.push(...(data as unknown as MealEntryRow[]));
        if (data.length === 0 || rows.length >= (count ?? 0)) break;
      }
      return rows.map(toMealEntry);
    },
  };
}
