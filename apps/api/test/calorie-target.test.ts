import { describe, expect, it } from 'vitest';
import {
  calorieTargetStateSchema,
  dailyNutritionSchema,
  updateCalorieInputsSchema,
  type CalorieInputs,
  type CalorieTarget,
} from '@dewem/validators';
import { describeCalorieTarget } from '../src/lib/calorie-target';
import { userA, userB } from './auth-helpers';
import { bearer, json, tokens } from './sprint2-helpers';
import { createSprint3TestApp, noInputs } from './sprint3-helpers';

const url = '/v1/me/calorie-target';
const today = '2026-12-29';
const inputs: CalorieInputs = {
  birthDate: '1996-06-15',
  sex: 'female',
  heightCm: 165,
  weightKg: 60.5,
  activityLevel: 'moderate',
  needsMedicalGuidance: false,
  bodyFatPercent: null,
  pace: 'fast',
};
const target: CalorieTarget = {
  caloriesKcal: 1850,
  formula: 'mifflin_st_jeor',
  bmrKcal: 1325,
  maintenanceKcal: 2054,
  goalAdjustmentPercent: -10,
  limitedBy: 'healthy_weight',
  raisedToMinimum: false,
  calculatedAt: '2026-12-29T08:00:00.000Z',
};

describe('describeCalorieTarget', () => {
  it('names every missing input, the goals included', () => {
    expect(
      describeCalorieTarget({
        inputs: noInputs,
        goals: [],
        target: null,
        today,
      }),
    ).toMatchObject({
      status: 'missing_inputs',
      target: null,
      missingInputs: [
        'goals',
        'birthDate',
        'sex',
        'heightCm',
        'weightKg',
        'activityLevel',
        'needsMedicalGuidance',
      ],
    });
    // Body fat and pace only refine a target, so they are never missing.
    expect(
      describeCalorieTarget({
        inputs: { ...inputs, weightKg: null },
        goals: ['strength'],
        target: null,
        today,
      }).missingInputs,
    ).toEqual(['weightKg']);
  });

  it.each([
    ['turned 18 today', { birthDate: '2008-12-29' }, null],
    ['is 17 until tomorrow', { birthDate: '2008-12-30' }, 'under_18'],
    [
      'needs medical guidance',
      { needsMedicalGuidance: true },
      'needs_medical_guidance',
    ],
    [
      'is 17 and needs medical guidance',
      { birthDate: '2010-01-01', needsMedicalGuidance: true },
      'under_18',
    ],
  ])('someone who %s', (_, changes, notAvailableReason) => {
    const state = describeCalorieTarget({
      inputs: { ...noInputs, ...changes },
      goals: [],
      target: null,
      today,
    });
    expect(state.notAvailableReason).toBe(notAvailableReason);
    expect(state.status).toBe(
      notAvailableReason ? 'not_available' : 'missing_inputs',
    );
    // Nobody is asked for personal data that cannot lead to a target.
    if (notAvailableReason) expect(state.missingInputs).toEqual([]);
  });
});

describe('/v1/me/calorie-target', () => {
  it('answers the target with its inputs and steps', async () => {
    const { app, calories, goals } = createSprint3TestApp();
    calories.inputs.set(userA.id, inputs);
    calories.targets.set(userA.id, target);
    goals.goals.set(userA.id, ['weight_loss']);

    const response = await app.request(url, bearer(tokens.member));
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    const body = calorieTargetStateSchema.parse(await response.json());
    expect(body).toEqual({
      status: 'ready',
      notAvailableReason: null,
      target,
      missingInputs: [],
      inputs: { ...inputs, goals: ['weight_loss'] },
    });

    // Nobody else sees it.
    const other = await app.request(url, bearer(tokens.other));
    expect(await other.json()).toMatchObject({
      status: 'missing_inputs',
      target: null,
      inputs: noInputs,
    });
  });

  it('changes only the given inputs, and never logs them', async () => {
    const { app, calories, logger } = createSprint3TestApp();
    calories.inputs.set(userA.id, inputs);

    const response = await app.request(
      `${url}/inputs`,
      json(tokens.member, 'PATCH', { weightKg: 62.3, activityLevel: null }),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      status: 'missing_inputs',
      missingInputs: ['goals', 'activityLevel'],
      inputs: { heightCm: 165, weightKg: 62.3, activityLevel: null },
    });
    expect(calories.inputs.has(userB.id)).toBe(false);
    expect(JSON.stringify(logger.info.mock.calls)).not.toContain('62.3');
  });

  it.each([
    {},
    { weightKg: 29.9 },
    { weightKg: '60' },
    { weightKg: 60.55 },
    { heightCm: 251 },
    { birthDate: '1899-12-31' },
    { birthDate: '2999-01-01' },
    { sex: 'other' },
    { activityLevel: 'lazy' },
    { needsMedicalGuidance: 'no' },
    { bodyFatPercent: 4 },
    { bodyFatPercent: 61 },
    { pace: 'extreme' },
    { goals: ['strength'] },
    { caloriesKcal: 900 },
    { weightKg: 60, userId: userB.id },
  ])('refuses %j', async (body) => {
    const { app, calories } = createSprint3TestApp();
    const response = await app.request(
      `${url}/inputs`,
      json(tokens.member, 'PATCH', body),
    );
    expect(response.status).toBe(422);
    expect(calories.store.saveInputs).not.toHaveBeenCalled();
  });

  it.each([
    [{ birthDate: 'soon' }, 'Enter your birth date as YYYY-MM-DD.'],
    [
      { birthDate: '1850-01-01' },
      'Enter a birth date between 1900-01-01 and today.',
    ],
    [{ heightCm: 20 }, 'Enter a height from 100 to 250 cm.'],
    [{ weightKg: '60' }, 'Enter a weight from 30 to 300 kg.'],
    [{ bodyFatPercent: 70 }, 'Enter a body fat percentage from 5 to 60.'],
    [{ weightKg: 60.25 }, 'Use at most 1 decimal.'],
  ])('explains what is wrong with %j, once', (body, message) => {
    const { error } = updateCalorieInputsSchema.safeParse(body);
    expect(error?.issues.map((issue) => issue.message)).toEqual([message]);
  });

  it('requires a signed-in user', async () => {
    const { app } = createSprint3TestApp();
    expect((await app.request(url)).status).toBe(401);
    expect(
      (await app.request(`${url}/inputs`, { method: 'PATCH' })).status,
    ).toBe(401);
  });

  it('shows up in the daily nutrition, apart from what was consumed', async () => {
    const { app, calories } = createSprint3TestApp();
    calories.targets.set(userA.id, target);
    const response = await app.request(
      '/v1/me/nutrition/daily?date=2026-12-28',
      bearer(tokens.member),
    );
    const body = dailyNutritionSchema.parse(await response.json());
    expect(body.consumed.caloriesKcal).toBe(190);
    expect(body.targets).toEqual({
      caloriesKcal: 1850,
      proteinG: null,
      carbsG: null,
      fatG: null,
    });
  });
});
