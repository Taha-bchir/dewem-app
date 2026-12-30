import type { Tables } from '@dewem/database/types';
import { validationError } from '@dewem/utils';
import type { MealEntry, UpdateMealEntryInput } from '@dewem/validators';
import {
  createUserClientFactory,
  databaseError,
  PG_ERROR,
  type SupabaseConfig,
  type UserClient,
  type UserScope,
} from '../lib/supabase';

export type MealEntryStore = {
  /** All of the caller's entries for one day (`YYYY-MM-DD`), oldest first. */
  listByDay(scope: UserScope & { date: string }): Promise<MealEntry[]>;
  /** All of the caller's entries from one day to another, both included, oldest day first. */
  listByRange(
    scope: UserScope & { from: string; to: string },
  ): Promise<MealEntry[]>;
  /**
   * Changes one of the caller's entries. `null` if it does not exist or belongs to someone
   * else. Throws `VALIDATION_FAILED` if the food does not exist or uses another unit.
   */
  update(
    scope: UserScope & { id: string; changes: UpdateMealEntryInput },
  ): Promise<MealEntry | null>;
  /** Deletes one of the caller's entries. `false` if there was none to delete. */
  remove(scope: UserScope & { id: string }): Promise<boolean>;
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

const selectEntries = (client: UserClient, userId: string) =>
  client
    .from('meal_entries')
    .select(ENTRY_COLUMNS, { count: 'exact' })
    .eq('user_id', userId);
type EntryQuery = ReturnType<typeof selectEntries>;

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

  async function readAll(
    { accessToken, userId }: UserScope,
    onDays: (query: EntryQuery) => EntryQuery,
  ): Promise<MealEntry[]> {
    const client = asUser(accessToken);
    const rows: MealEntryRow[] = [];

    // Supabase caps the rows of one response. Read on until the days are complete, so a
    // total is never calculated from part of them.
    for (;;) {
      const { data, error, count } = await onDays(selectEntries(client, userId))
        .order('eaten_on', { ascending: true })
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
  }

  return {
    listByDay: ({ date, ...scope }) =>
      readAll(scope, (query) => query.eq('eaten_on', date)),

    listByRange: ({ from, to, ...scope }) =>
      readAll(scope, (query) =>
        query.gte('eaten_on', from).lte('eaten_on', to),
      ),

    async update({ accessToken, userId, id, changes }) {
      const client = asUser(accessToken);
      // Fields left undefined are dropped from the request, so they stay as they are.
      const { data, error } = await client
        .from('meal_entries')
        .update({
          food_id: changes.foodId,
          quantity: changes.quantity,
          quantity_unit: changes.quantityUnit,
          meal_type: changes.mealType,
          eaten_on: changes.eatenOn,
        })
        .eq('id', id)
        .eq('user_id', userId)
        .select(ENTRY_COLUMNS)
        .maybeSingle();
      if (!error) {
        return data ? toMealEntry(data as unknown as MealEntryRow) : null;
      }
      if (error.code !== PG_ERROR.foreignKeyViolation) {
        throw databaseError(error);
      }

      // The pair (food, unit) matches no food: find out which of the two is wrong.
      if (changes.foodId) {
        const { data: food, error: foodError } = await client
          .from('foods')
          .select('id')
          .eq('id', changes.foodId)
          .maybeSingle();
        if (foodError) throw databaseError(foodError);
        if (!food) {
          throw validationError([
            { path: ['foodId'], message: 'Choose a food that exists.' },
          ]);
        }
      }
      throw validationError([
        {
          path: ['quantityUnit'],
          message: 'Enter the quantity in the serving unit of the food.',
        },
      ]);
    },

    async remove({ accessToken, userId, id }) {
      const { data, error } = await asUser(accessToken)
        .from('meal_entries')
        .delete()
        .eq('id', id)
        .eq('user_id', userId)
        .select('id')
        .maybeSingle();
      if (error) throw databaseError(error);
      return data !== null;
    },
  };
}
