import {
  CALORIE_TARGET_INPUTS,
  CALORIE_TARGET_MIN_AGE,
  type CalorieInputs,
  type CalorieTarget,
  type CalorieTargetState,
  type FitnessGoal,
} from '@dewem/validators';

/** True from the 18th birthday on, for `YYYY-MM-DD` dates. */
function isOldEnough(birthDate: string, today: string) {
  const year = Number(today.slice(0, 4)) - CALORIE_TARGET_MIN_AGE;
  return birthDate <= `${String(year).padStart(4, '0')}${today.slice(4)}`;
}

/** Explains a target, or why there is none. The database does the calculation itself. */
export function describeCalorieTarget({
  inputs,
  goals,
  target,
  today,
}: {
  inputs: CalorieInputs;
  goals: FitnessGoal[];
  target: CalorieTarget | null;
  today: string;
}): CalorieTargetState {
  const all = { ...inputs, goals };
  const notAvailableReason =
    inputs.birthDate !== null && !isOldEnough(inputs.birthDate, today)
      ? 'under_18'
      : inputs.needsMedicalGuidance
        ? 'needs_medical_guidance'
        : null;
  return {
    status: target
      ? 'ready'
      : notAvailableReason
        ? 'not_available'
        : 'missing_inputs',
    notAvailableReason: target ? null : notAvailableReason,
    target,
    // Never ask for more personal data when it cannot lead to a target.
    missingInputs: notAvailableReason
      ? []
      : CALORIE_TARGET_INPUTS.filter((name) =>
          name === 'goals' ? goals.length === 0 : all[name] === null,
        ),
    inputs: all,
  };
}
