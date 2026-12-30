# Nutrition data model

Migrations: `20261229100000_create_foods_and_meal_entries.sql` and `20261229120000_create_calorie_targets.sql`. Validation lives in `foods.ts`, `meal-entries.ts` and `calorie-targets.ts` in `packages/validators/src/`.

## `public.foods`

The shared food catalogue. Signed-in users can read it; only migrations and trusted server-side code write it.

| Column                          | Type          | Notes                                                          |
| ------------------------------- | ------------- | -------------------------------------------------------------- |
| `id`                            | uuid          | Primary key.                                                   |
| `name`                          | text          | Required, trimmed, 1–120 characters, unique ignoring case.     |
| `serving_size`                  | numeric(8, 2) | Above 0, up to 10000. The amount the nutrients are for.        |
| `serving_unit`                  | `food_unit`   | `g`, `ml` or `piece`.                                          |
| `calories_kcal`                 | numeric(8, 2) | Required, 0–10000, per serving.                                |
| `protein_g`, `carbs_g`, `fat_g` | numeric(8, 2) | 0–1000, per serving. **`NULL` means unknown; `0` means none.** |

For foods measured in grams, the known macros cannot weigh more than the serving (with 5% left for rounding).

## `public.meal_entries`

| Column          | Type          | Notes                                                      |
| --------------- | ------------- | ---------------------------------------------------------- |
| `id`            | uuid          | Primary key.                                               |
| `user_id`       | uuid          | The owner. Users can never change it.                      |
| `food_id`       | uuid          | The food eaten. A food in use cannot be deleted.           |
| `quantity`      | numeric(8, 2) | Above 0, up to 10000.                                      |
| `quantity_unit` | `food_unit`   | Must be the food's `serving_unit`.                         |
| `meal_type`     | `meal_type`   | `breakfast`, `lunch`, `dinner` or `snacks`.                |
| `eaten_on`      | date          | The user's local day, sent by the client. From 2000-01-01. |

Users can read, add, change and remove only their own rows (row-level security).

### Units

`(food_id, quantity_unit)` references `foods (id, serving_unit)`, so the database refuses an entry in any other unit. The nutrients of an entry are therefore always:

```text
nutrient = food nutrient × quantity / serving_size
```

Grams and millilitres are never converted into each other: that needs a density the catalogue does not have.

### Corrections to a food

Entries link to the food and do not copy its nutrients. Correcting a food also corrects past totals.

## `public.calorie_inputs`

What the calorie target of each user is based on. Users can read, add, change and remove only their own row. The fitness goals are also needed; they stay in `public.user_fitness_goals`.

| Column                   | Type              | Needed | Notes                                                                                                                                                                 |
| ------------------------ | ----------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `user_id`                | uuid              |        | The owner, and the primary key.                                                                                                                                       |
| `birth_date`             | date              | Yes    | From 1900-01-01. Stored instead of the age, which would go stale.                                                                                                     |
| `sex`                    | `calculation_sex` | Yes    | `female` or `male`: which variant of the formula to use.                                                                                                              |
| `height_cm`              | numeric(4, 1)     | Yes    | 100–250.                                                                                                                                                              |
| `weight_kg`              | numeric(4, 1)     | Yes    | 30–300.                                                                                                                                                               |
| `activity_level`         | `activity_level`  | Yes    | `sedentary`, `light`, `moderate`, `active` or `very_active`.                                                                                                          |
| `needs_medical_guidance` | boolean           | Yes    | One yes or no for pregnancy, breastfeeding, eating disorders, and conditions or medicines that affect the diet. Which one it is is never stored, to protect the user. |
| `body_fat_percent`       | numeric(3, 1)     | No     | 5–60.                                                                                                                                                                 |
| `pace`                   | `goal_pace`       | No     | `gentle`, `standard` or `fast`. `NULL` counts as `standard`.                                                                                                          |

## `public.calorie_targets`

The calculated target, one row per user: `calories_kcal`, the steps behind it (`formula`, `bmr_kcal`, `maintenance_kcal`, `goal_adjustment_percent`, `limited_by`, `raised_to_minimum`) and `calculated_at`. Users can read their own row but never write it.

Triggers recalculate the target in the same transaction that changes an input or a goal, and remove it when a required input is cleared. `get_calorie_target()` also recalculates before it answers, because a birthday changes the result without any input changing.

### Calorie target rules

> **Status: proposed, not approved.** The task asks for "product-approved calculation rules", and no approved rules were found in the repository or on the task board. The product owner must approve or correct them before launch, ideally together with a dietitian.

**Who gets no target.** Anyone under 18 (PB-017), and anyone who answers yes to the medical question. They should be referred to a doctor or dietitian. There is also no target until every needed input is known.

**1. Energy at rest**

- Normally Mifflin–St Jeor: `10 × weight (kg) + 6.25 × height (cm) − 5 × age`, then `+ 5` for `male` or `− 161` for `female`.
- With a known body fat percentage, Katch–McArdle: `370 + 21.6 × lean mass (kg)`. Two people of the same weight can have very different amounts of muscle, and muscle uses more energy.

**2. Energy in a normal day**: the result times 1.2 (`sedentary`), 1.375 (`light`), 1.55 (`moderate`), 1.725 (`active`) or 1.9 (`very_active`).

**3. The goal, at the user's pace**

| Goal                                       | Gentle | Standard | Fast |
| ------------------------------------------ | -----: | -------: | ---: |
| Weight loss                                |   −10% |     −15% | −20% |
| Muscle building                            |    +5% |     +10% | +15% |
| Both of them together, or only other goals |     0% |       0% |   0% |

**4. Limits that protect the person**, whatever pace they chose. The first one that applies counts:

| `limited_by`     | Applies to                                                                               | Effect       |
| ---------------- | ---------------------------------------------------------------------------------------- | ------------ |
| `underweight`    | Weight loss with a BMI below 18.5                                                        | 0%           |
| `older_adult`    | Weight loss from the age of 65                                                           | 0%           |
| `healthy_weight` | Weight loss with a BMI from 18.5 to below 25                                             | −10% at most |
| `high_weight`    | Muscle building with a BMI of 30 or more, unless a body fat below 25% shows it is muscle | 0%           |

**5. Rounding and minimum**: to the nearest 10 kcal, and never below 1200 kcal (`female`) or 1500 kcal (`male`).

#### The same goal, different people

All of them chose weight loss at the standard pace, with a `moderate` activity level:

| Person                   | Normal day | Change | Target | Why                         |
| ------------------------ | ---------: | -----: | -----: | --------------------------- |
| Woman, 30, 165 cm, 80 kg |       2356 |   −15% |   2000 | The pace she chose          |
| Woman, 30, 165 cm, 60 kg |       2046 |   −10% |   1840 | Already at a healthy weight |
| Woman, 30, 165 cm, 48 kg |       1860 |     0% |   1860 | Already underweight         |
| Woman, 65, 165 cm, 80 kg |       2085 |     0% |   2090 | Older adult                 |
| Woman, 30, pregnant      |          — |      — |   none | Needs medical guidance      |

#### Where the rules come from

Abstracts and guideline summaries were checked in December 2026, not every full text.

| Rule                               | Basis                                                                                                                                                                                                                                                                                                                                 |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mifflin–St Jeor                    | Mifflin et al., Am J Clin Nutr 1990;51:241–247. A [2005 systematic review](https://www.qxmd.com/r/15883556) found it the most reliable of the common equations, with noteworthy errors for some individuals. Older adults and ethnic minorities were underrepresented.                                                                |
| Katch–McArdle                      | McArdle, Essentials of Exercise Physiology, 2006. A [2023 meta-analysis](https://pubmed.ncbi.nlm.nih.gov/37632665/) found that Mifflin–St Jeor misjudges athletes. [Home scales](https://pubmed.ncbi.nlm.nih.gov/20054195/) are less reliable for one person, so body fat is optional.                                                |
| Minimum of 1200 and 1500 kcal      | The lower ends of the ranges in the [2013 AHA/ACC/TOS guideline](https://pmc.ncbi.nlm.nih.gov/articles/PMC5819889) for weight loss.                                                                                                                                                                                                   |
| No weight loss from 65             | [ESPEN guideline](https://pubmed.ncbi.nlm.nih.gov/35306388/): only for obese older people with weight-related health problems, combined with exercise. The app cannot judge that. ESPEN counts from 65; the backlog's Seniors band (PB-004) starts at 60.                                                                             |
| Pregnancy and breastfeeding        | [NICE](https://www.nice.org.uk/guidance/ph27/chapter/1-Re) and the UK's [SACN](https://www.gov.uk/government/publications/nutrition-and-maternal-weight-outcomes-sacn-report/nutrition-and-maternal-weight-outcomes-sacn-report-summary) advise against dieting in pregnancy. NICE NG247 (2025) is newer and still has to be checked. |
| Muscle building percentages        | A [2019 review](https://pubmed.ncbi.nlm.nih.gov/31247944/) suggests 10–20% for bodybuilders, and less for advanced ones. Most users are not bodybuilders, so the range here is lower.                                                                                                                                                 |
| **Team choices, without a source** | The activity factors (widely used, but no primary source was checked), the weight loss percentages, and the `underweight`, `healthy_weight` and `high_weight` limits. Eating disorders and medical conditions are in the medical question as a precaution. These need the closest look.                                               |

A target is an estimate: two people with the same data can still differ. The app should say so, and that it is not medical advice.

#### Still to decide

- **Approval** of the rules above, and of the wording of the medical question.
- **Consent.** The inputs are health data. The backlog asks for explicit consent for a health profile (PB-025), but there is no place to record it yet, for this feature or any other.
- **Seniors.** The limit on weight loss starts at 65, like in the guideline, while the backlog's Seniors band starts at 60.

All of these numbers are in one database function, `calculate_calorie_target()`. To change one after the migration is applied, replace the function in a new migration, then run `refresh_calorie_target()` for every user in `calorie_inputs`.

## Seeded foods

Typical generic values, rounded, for development and tests. They are not a verified nutrition source: have them reviewed before launch.

| Food                   | Serving | kcal | Protein (g) | Carbs (g) | Fat (g) |
| ---------------------- | ------- | ---: | ----------: | --------: | ------: |
| Chicken breast, cooked | 100 g   |  165 |          31 |         0 |     3.6 |
| Salmon, cooked         | 100 g   |  206 |        22.1 |         0 |    12.4 |
| White rice, cooked     | 100 g   |  130 |         2.7 |      28.2 |     0.3 |
| Lentils, cooked        | 100 g   |  116 |           9 |      20.1 |     0.4 |
| Rolled oats, dry       | 100 g   |  379 |        13.2 |      67.7 |     6.5 |
| Broccoli, cooked       | 100 g   |   35 |         2.4 |       7.2 |     0.4 |
| Whole milk             | 100 ml  |   63 |         3.3 |       4.9 |     3.4 |
| Olive oil              | 100 ml  |  807 |           0 |         0 |    91.3 |
| Egg, boiled, large     | 1 piece |   78 |         6.3 |       0.6 |     5.3 |
| Banana, medium         | 1 piece |  105 |         1.3 |        27 |     0.4 |
