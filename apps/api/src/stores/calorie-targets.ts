import type { Tables } from '@dewem/database/types';
import type {
  CalorieInputs,
  CalorieTarget,
  UpdateCalorieInputs,
} from '@dewem/validators';
import {
  createUserClientFactory,
  databaseError,
  type SupabaseConfig,
  type UserScope,
} from '../lib/supabase';

export type CalorieTargetStore = {
  /** What the caller's target is based on. Every field is `null` until it is entered. */
  readInputs(scope: UserScope): Promise<CalorieInputs>;
  /** Changes only the given fields. The database updates the target in the same step. */
  saveInputs(
    scope: UserScope & { changes: UpdateCalorieInputs },
  ): Promise<CalorieInputs>;
  /** The caller's current target, or `null` if it cannot be calculated. */
  readTarget(scope: UserScope): Promise<CalorieTarget | null>;
};

const INPUT_COLUMNS =
  'birth_date, sex, height_cm, weight_kg, activity_level, needs_medical_guidance, body_fat_percent, pace';

type InputsRow = Omit<
  Tables<'calorie_inputs'>,
  'user_id' | 'created_at' | 'updated_at'
>;

const toInputs = (row: InputsRow | null): CalorieInputs => ({
  birthDate: row?.birth_date ?? null,
  sex: row?.sex ?? null,
  heightCm: row?.height_cm ?? null,
  weightKg: row?.weight_kg ?? null,
  activityLevel: row?.activity_level ?? null,
  needsMedicalGuidance: row?.needs_medical_guidance ?? null,
  bodyFatPercent: row?.body_fat_percent ?? null,
  pace: row?.pace ?? null,
});

/**
 * Calorie targets and their inputs, queried as the signed-in user. The rules live in the
 * database, in `calculate_calorie_target()`: a target is saved there and only there.
 */
export function createSupabaseCalorieTargetStore(
  config: SupabaseConfig,
): CalorieTargetStore {
  const asUser = createUserClientFactory(config);

  return {
    async readInputs({ accessToken, userId }) {
      const { data, error } = await asUser(accessToken)
        .from('calorie_inputs')
        .select(INPUT_COLUMNS)
        .eq('user_id', userId)
        .maybeSingle();
      if (error) throw databaseError(error);
      return toInputs(data);
    },

    async saveInputs({ accessToken, userId, changes }) {
      const { data, error } = await asUser(accessToken)
        .from('calorie_inputs')
        .upsert(
          // Fields left undefined are dropped from the request, so they stay as they are.
          {
            user_id: userId,
            birth_date: changes.birthDate,
            sex: changes.sex,
            height_cm: changes.heightCm,
            weight_kg: changes.weightKg,
            activity_level: changes.activityLevel,
            needs_medical_guidance: changes.needsMedicalGuidance,
            body_fat_percent: changes.bodyFatPercent,
            pace: changes.pace,
          },
          { onConflict: 'user_id' },
        )
        .select(INPUT_COLUMNS)
        .single();
      if (error) throw databaseError(error);
      return toInputs(data);
    },

    async readTarget({ accessToken }) {
      const { data, error } = await asUser(accessToken)
        .rpc('get_calorie_target')
        .maybeSingle();
      if (error) throw databaseError(error);
      return data
        ? {
            caloriesKcal: data.calories_kcal,
            formula: data.formula,
            bmrKcal: data.bmr_kcal,
            maintenanceKcal: data.maintenance_kcal,
            goalAdjustmentPercent: data.goal_adjustment_percent,
            limitedBy: data.limited_by,
            raisedToMinimum: data.raised_to_minimum,
            calculatedAt: new Date(data.calculated_at).toISOString(),
          }
        : null;
    },
  };
}
