'use client';

import { useState, type FormEvent } from 'react';
import {
  DemoNotice,
  Field,
  PageHeader,
  Panel,
  ProgressBar,
  inputClassName,
} from '@/components/dewem/primitives';
import { Button } from '@/components/ui/button';
import {
  mealsToday,
  nutritionTargets,
  recipes,
  regimes,
} from '@/lib/demo/health';
import { useI18n } from '@/lib/demo/session';
import { formatNumber } from '@/lib/format';
import { localize } from '@/lib/i18n';
import type { Meal } from '@/lib/demo/types';

const WATER_STEP_ML = 250;
const mealCategories: Meal['category'][] = [
  'breakfast',
  'lunch',
  'dinner',
  'snacks',
];

export function NutritionView() {
  const { t, lang } = useI18n();
  const copy = t.member.nutrition;
  const [loggedMeals, setLoggedMeals] = useState<Meal[]>([]);
  const [waterMl, setWaterMl] = useState(0);
  const [nameError, setNameError] = useState<string | undefined>();
  const [notice, setNotice] = useState<string | null>(null);

  const meals = [...mealsToday, ...loggedMeals];
  const knownKcal = meals.reduce((sum, meal) => sum + (meal.kcal ?? 0), 0);
  const knownProtein = meals.reduce(
    (sum, meal) => sum + (meal.proteinG ?? 0),
    0,
  );
  const unknownCount = meals.filter((meal) => meal.kcal === null).length;

  const handleLogMeal = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get('foodName') ?? '').trim();
    if (!name) {
      setNameError(copy.nameRequired);
      setNotice(null);
      return;
    }
    const portion = Number(form.get('portion') ?? 0);
    const category = String(
      form.get('category') ?? 'snacks',
    ) as Meal['category'];
    setNameError(undefined);
    setLoggedMeals((previous) => [
      ...previous,
      {
        id: `logged-${previous.length + 1}`,
        name: { en: name, fr: name },
        category,
        time: String(form.get('time') ?? ''),
        portionG: Number.isFinite(portion) ? portion : 0,
        kcal: null,
        proteinG: null,
        carbsG: null,
        fatsG: null,
        day: '2026-12-09',
      },
    ]);
    setNotice(copy.mealSaved);
    event.currentTarget.reset();
  };

  return (
    <div className="grid gap-6">
      <PageHeader title={copy.title} description={copy.body} />
      <DemoNotice />
      <p className="text-muted-foreground text-sm leading-relaxed">
        {copy.disclaimer}
      </p>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title={copy.dailyMeals}>
          <div className="grid gap-4">
            <ProgressBar
              value={(knownKcal / nutritionTargets.kcal) * 100}
              label={`${copy.calories}: ${formatNumber(knownKcal, lang, 0)} / ${formatNumber(nutritionTargets.kcal, lang, 0)} ${t.common.units.kcal}`}
            />
            <ProgressBar
              value={(knownProtein / nutritionTargets.proteinG) * 100}
              label={`${copy.protein}: ${formatNumber(knownProtein, lang, 0)} / ${nutritionTargets.proteinG} ${t.common.units.g}`}
            />
            <ProgressBar
              value={(waterMl / nutritionTargets.waterMl) * 100}
              label={`${copy.water}: ${waterMl} / ${nutritionTargets.waterMl} ${t.common.units.ml}`}
            />
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setWaterMl((value) => value + WATER_STEP_ML)}
              >
                {copy.addWater}
              </Button>
              {unknownCount > 0 && (
                <p className="text-muted-foreground text-xs">
                  {copy.unknown}: {unknownCount}
                </p>
              )}
            </div>
          </div>
          <ul className="mt-4 grid gap-3 text-sm">
            {meals.map((meal) => (
              <li
                key={meal.id}
                className="border-border flex justify-between gap-3 border-t pt-3"
              >
                <span>
                  <span className="block font-medium">
                    {localize(meal.name, lang)}
                  </span>
                  <span className="text-muted-foreground">{`${copy.mealCategories[meal.category]} · ${meal.time} · ${meal.portionG} ${t.common.units.g}`}</span>
                </span>
                <span className="shrink-0 tabular-nums">
                  {meal.kcal === null
                    ? copy.unknown
                    : `${meal.kcal} ${t.common.units.kcal}`}
                </span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title={copy.logMeal}>
          <form onSubmit={handleLogMeal} noValidate className="grid gap-4">
            <Field id="foodName" label={copy.foodName} error={nameError}>
              <input
                id="foodName"
                name="foodName"
                className={inputClassName}
                aria-invalid={nameError ? true : undefined}
                aria-describedby={nameError ? 'foodName-error' : undefined}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field id="portion" label={copy.portion}>
                <input
                  id="portion"
                  name="portion"
                  type="number"
                  min={0}
                  className={inputClassName}
                />
              </Field>
              <Field id="time" label={copy.time}>
                <input
                  id="time"
                  name="time"
                  type="time"
                  className={inputClassName}
                />
              </Field>
            </div>
            <Field id="category" label={copy.mealCategory}>
              <select
                id="category"
                name="category"
                defaultValue="snacks"
                className={inputClassName}
              >
                {mealCategories.map((category) => (
                  <option key={category} value={category}>
                    {copy.mealCategories[category]}
                  </option>
                ))}
              </select>
            </Field>
            <div className="flex items-center gap-3">
              <Button type="submit">{copy.logMeal}</Button>
              {notice && (
                <p role="status" className="text-muted-foreground text-sm">
                  {notice}
                </p>
              )}
            </div>
          </form>
        </Panel>
      </div>

      <Panel title={copy.regimeCatalogue}>
        <ul className="grid gap-3 md:grid-cols-3">
          {regimes.map((regime) => (
            <li key={regime.id} className="border-border rounded-lg border p-4">
              <p className="font-medium">{localize(regime.name, lang)}</p>
              <p className="text-muted-foreground mt-1 text-sm">
                {localize(regime.description, lang)}
              </p>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title={copy.library} description={copy.libraryBody}>
        <ul className="grid gap-4 md:grid-cols-2">
          {recipes.map((recipe) => (
            <li
              key={recipe.id}
              className="border-border grid gap-3 rounded-lg border p-4"
            >
              <h3 className="font-semibold">{localize(recipe.name, lang)}</h3>
              <p className="text-muted-foreground text-sm">{`${copy.servings}: ${recipe.servings}`}</p>
              <div className="text-sm">
                <p className="font-medium">{copy.ingredients}</p>
                <ul className="list-disc pl-5">
                  {recipe.ingredients.map((item) => (
                    <li key={item.en}>{localize(item, lang)}</li>
                  ))}
                </ul>
              </div>
              <div className="text-sm">
                <p className="font-medium">{copy.preparation}</p>
                <ol className="list-decimal pl-5">
                  {recipe.preparation.map((step) => (
                    <li key={step.en}>{localize(step, lang)}</li>
                  ))}
                </ol>
              </div>
              <p className="text-muted-foreground text-sm tabular-nums">
                {copy.nutritionInfo}:{' '}
                {recipe.kcalPerServing === null
                  ? copy.unknown
                  : `${recipe.kcalPerServing} ${t.common.units.kcal}`}
              </p>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
