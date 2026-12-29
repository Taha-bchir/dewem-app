import { describe, expect, it } from 'vitest';
import {
  foodQuantitySchema,
  foodSchema,
  foodUnitSchema,
  mealDateSchema,
} from '@dewem/validators';

const food = {
  id: '00000000-0000-4000-8000-0000000000f1',
  name: 'Lentils',
  servingSize: 100,
  servingUnit: 'g',
  caloriesKcal: 116,
  proteinG: null,
  carbsG: 20.1,
  fatG: 0,
};
const accepts = (
  schema: { safeParse(value: unknown): { success: boolean } },
  value: unknown,
) => schema.safeParse(value).success;

describe('food schema', () => {
  it('keeps an unknown macro apart from zero', () => {
    expect(foodSchema.parse(food)).toMatchObject({ proteinG: null, fatG: 0 });
  });

  it.each([
    ['missing calories', { caloriesKcal: null }],
    ['a macro left out', { carbsG: undefined }],
    ['a negative macro', { fatG: -1 }],
    ['an empty serving', { servingSize: 0 }],
    ['an unknown unit', { servingUnit: 'cup' }],
    ['a blank name', { name: ' ' }],
  ])('refuses %s', (_, change) => {
    expect(accepts(foodSchema, { ...food, ...change })).toBe(false);
  });
});

describe('meal fields', () => {
  it.each([0.01, 0.33, 1.1, 150, 10_000])('accepts quantity %s', (value) => {
    expect(accepts(foodQuantitySchema, value)).toBe(true);
  });

  it.each([0, -1, 0.001, 10_000.01, Infinity, NaN, '5'])(
    'refuses quantity %s',
    (value) => {
      expect(accepts(foodQuantitySchema, value)).toBe(false);
    },
  );

  it('accepts only the agreed units', () => {
    expect(['g', 'ml', 'piece'].every((u) => accepts(foodUnitSchema, u))).toBe(
      true,
    );
    expect(accepts(foodUnitSchema, 'oz')).toBe(false);
  });

  it.each([
    ['2026-12-29', true],
    ['2028-02-29', true],
    ['2026-02-29', false],
    ['1999-12-31', false],
    ['29/12/2026', false],
    ['2026-12-29T10:00:00Z', false],
  ])('date %s: %s', (value, expected) => {
    expect(accepts(mealDateSchema, value)).toBe(expected);
  });
});
