# Nutrition data model

Migration: `20261229100000_create_foods_and_meal_entries.sql`. Validation lives in `packages/validators/src/foods.ts` and `packages/validators/src/meal-entries.ts`.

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
