import type {
  Localized,
  Measurement,
  Meal,
  Recipe,
  Regime,
  Strength,
} from './types';

const L = (en: string, fr: string): Localized => ({ en, fr });

/** Demo measurement history for the demo member. Values are illustrative. */
export const measurements: Measurement[] = [
  {
    date: '2026-03-14',
    weightKg: 66.9,
    chestCm: 92,
    waistCm: 76,
    hipsCm: 97,
    armsCm: 29.5,
    thighsCm: 55,
    bodyFatPct: null,
  },
  {
    date: '2026-04-11',
    weightKg: 66.2,
    chestCm: 92.5,
    waistCm: 75.5,
    hipsCm: 96.5,
    armsCm: 30,
    thighsCm: 55.5,
    bodyFatPct: null,
  },
  {
    date: '2026-05-09',
    weightKg: 65.8,
    chestCm: 93,
    waistCm: 75,
    hipsCm: 96.5,
    armsCm: 30.4,
    thighsCm: 56,
    bodyFatPct: null,
  },
  {
    date: '2026-06-06',
    weightKg: 65.1,
    chestCm: 93.5,
    waistCm: 74.5,
    hipsCm: 96,
    armsCm: 30.8,
    thighsCm: 56.5,
    bodyFatPct: null,
  },
  {
    date: '2026-07-04',
    weightKg: 64.9,
    chestCm: 94,
    waistCm: 74,
    hipsCm: 96,
    armsCm: 31.2,
    thighsCm: 57,
    bodyFatPct: null,
  },
  {
    date: '2026-08-01',
    weightKg: 64.6,
    chestCm: 94.2,
    waistCm: 74,
    hipsCm: 95.5,
    armsCm: 31.5,
    thighsCm: 57.2,
    bodyFatPct: null,
  },
  {
    date: '2026-09-05',
    weightKg: 64.4,
    chestCm: 94.5,
    waistCm: 73.5,
    hipsCm: 95.5,
    armsCm: 31.8,
    thighsCm: 57.5,
    bodyFatPct: null,
  },
  {
    date: '2026-10-03',
    weightKg: 64.3,
    chestCm: 95,
    waistCm: 73.5,
    hipsCm: 95,
    armsCm: 32,
    thighsCm: 58,
    bodyFatPct: null,
  },
  {
    date: '2026-11-07',
    weightKg: 64.2,
    chestCm: 95.2,
    waistCm: 73,
    hipsCm: 95,
    armsCm: 32.3,
    thighsCm: 58.2,
    bodyFatPct: null,
  },
];

/** Estimated one-rep maxes computed from logged sets (demo values). */
export const strengthHistory: Strength[] = [
  { date: '2026-03-14', exerciseId: 'back-squat', estimatedOneRepMaxKg: 85 },
  { date: '2026-05-09', exerciseId: 'back-squat', estimatedOneRepMaxKg: 90 },
  { date: '2026-07-04', exerciseId: 'back-squat', estimatedOneRepMaxKg: 94 },
  { date: '2026-09-05', exerciseId: 'back-squat', estimatedOneRepMaxKg: 97 },
  { date: '2026-11-07', exerciseId: 'back-squat', estimatedOneRepMaxKg: 100 },
  {
    date: '2026-03-14',
    exerciseId: 'barbell-bench-press',
    estimatedOneRepMaxKg: 60,
  },
  {
    date: '2026-05-09',
    exerciseId: 'barbell-bench-press',
    estimatedOneRepMaxKg: 64,
  },
  {
    date: '2026-07-04',
    exerciseId: 'barbell-bench-press',
    estimatedOneRepMaxKg: 67,
  },
  {
    date: '2026-09-05',
    exerciseId: 'barbell-bench-press',
    estimatedOneRepMaxKg: 69,
  },
  {
    date: '2026-11-07',
    exerciseId: 'barbell-bench-press',
    estimatedOneRepMaxKg: 71,
  },
];

/** Meals logged for the demo day. A null value means the nutrition value is unknown and is never estimated. */
export const mealsToday: Meal[] = [
  {
    id: 'm1',
    name: L(
      'Greek yogurt, oats, berries',
      'Yaourt grec, flocons d’avoine, fruits rouges',
    ),
    category: 'breakfast',
    time: '07:45',
    portionG: 380,
    kcal: 410,
    proteinG: 28,
    carbsG: 46,
    fatsG: 11,
    day: '2026-12-09',
  },
  {
    id: 'm2',
    name: L('Chicken rice bowl', 'Bol poulet riz'),
    category: 'lunch',
    time: '12:50',
    portionG: 450,
    kcal: 620,
    proteinG: 46,
    carbsG: 68,
    fatsG: 14,
    day: '2026-12-09',
  },
  {
    id: 'm3',
    name: L('Homemade lentil soup', 'Soupe de lentilles maison'),
    category: 'dinner',
    time: '19:30',
    portionG: 400,
    kcal: null,
    proteinG: null,
    carbsG: null,
    fatsG: null,
    day: '2026-12-09',
  },
  {
    id: 'm4',
    name: L('Apple and almonds', 'Pomme et amandes'),
    category: 'snacks',
    time: '16:10',
    portionG: 180,
    kcal: 230,
    proteinG: 6,
    carbsG: 26,
    fatsG: 13,
    day: '2026-12-09',
  },
];

export const nutritionTargets = {
  kcal: 2300,
  proteinG: 150,
  carbsG: 240,
  fatsG: 70,
  waterMl: 2500,
};

export const recipes: Recipe[] = [
  {
    id: 'chicken-rice-bowl',
    name: L('Chicken rice bowl', 'Bol poulet riz'),
    servings: 2,
    ingredients: [
      L('200 g chicken breast', '200 g blanc de poulet'),
      L('150 g cooked basmati rice', '150 g de riz basmati cuit'),
      L('1 courgette', '1 courgette'),
      L('1 tsp olive oil', '1 c. à café d’huile d’olive'),
    ],
    preparation: [
      L(
        'Season and grill the chicken for 6 to 7 minutes per side.',
        'Assaisonnez et grillez le poulet 6 à 7 minutes de chaque côté.',
      ),
      L(
        'Sauté the courgette in olive oil.',
        'Faites sauter la courgette dans l’huile d’olive.',
      ),
      L('Assemble over the rice.', 'Assemblez sur le riz.'),
    ],
    kcalPerServing: 520,
    proteinG: 42,
    carbsG: 58,
    fatsG: 10,
    tone: 'warm',
  },
  {
    id: 'lentil-soup',
    name: L('Homemade lentil soup', 'Soupe de lentilles maison'),
    servings: 4,
    ingredients: [
      L('200 g red lentils', '200 g de lentilles corail'),
      L('1 carrot', '1 carotte'),
      L('1 onion', '1 oignon'),
      L('Spices to taste', 'Épices au goût'),
    ],
    preparation: [
      L('Sweat the onion and carrot.', 'Faites suer l’oignon et la carotte.'),
      L(
        'Add lentils and water, simmer 20 minutes.',
        'Ajoutez les lentilles et l’eau, laissez mijoter 20 minutes.',
      ),
      L('Blend until smooth.', 'Mixez jusqu’à obtenir une texture lisse.'),
    ],
    kcalPerServing: null,
    proteinG: null,
    carbsG: null,
    fatsG: null,
    tone: 'sand',
  },
  {
    id: 'greek-yogurt-bowl',
    name: L('Greek yogurt oat bowl', 'Bol yaourt grec flocons d’avoine'),
    servings: 1,
    ingredients: [
      L('200 g Greek yogurt', '200 g de yaourt grec'),
      L('40 g oats', '40 g de flocons d’avoine'),
      L('80 g berries', '80 g de fruits rouges'),
    ],
    preparation: [
      L(
        'Stir oats into the yogurt and rest 5 minutes.',
        'Incorporez les flocons au yaourt et laissez reposer 5 minutes.',
      ),
      L('Top with berries.', 'Garnissez de fruits rouges.'),
    ],
    kcalPerServing: 410,
    proteinG: 28,
    carbsG: 46,
    fatsG: 11,
    tone: 'blue',
  },
  {
    id: 'mediterranean-salmon',
    name: L('Mediterranean salmon traybake', 'Saumon méditerranéen au four'),
    servings: 2,
    ingredients: [
      L('2 salmon fillets', '2 pavés de saumon'),
      L('Cherry tomatoes', 'Tomates cerises'),
      L('Olive oil and lemon', 'Huile d’olive et citron'),
    ],
    preparation: [
      L(
        'Arrange on a tray with tomatoes and oil.',
        'Disposez sur une plaque avec les tomates et l’huile.',
      ),
      L(
        'Bake at 200 °C for 15 minutes.',
        'Enfournez à 200 °C pendant 15 minutes.',
      ),
    ],
    kcalPerServing: null,
    proteinG: null,
    carbsG: null,
    fatsG: null,
    tone: 'green',
  },
];

export const regimes: Regime[] = [
  {
    id: 'balanced',
    name: L('Balanced nutrition', 'Alimentation équilibrée'),
    description: L(
      'Varied meals with moderate portions of protein, carbohydrates and fats.',
      'Repas variés avec des portions modérées de protéines, glucides et lipides.',
    ),
  },
  {
    id: 'high-protein',
    name: L('High protein', 'Riche en protéines'),
    description: L(
      'Protein-forward meals to support muscle maintenance during training.',
      'Repas centrés sur les protéines pour soutenir le maintien musculaire.',
    ),
  },
  {
    id: 'mediterranean',
    name: L('Mediterranean', 'Méditerranéen'),
    description: L(
      'Vegetables, legumes, olive oil, fish and whole grains.',
      'Légumes, légumineuses, huile d’olive, poisson et céréales complètes.',
    ),
  },
  {
    id: 'vegetarian',
    name: L('Vegetarian', 'Végétarien'),
    description: L(
      'Plant-forward plan with dairy and eggs. Ensure adequate protein sources.',
      'Plan centré sur les végétaux avec laitages et œufs. Veillez à des sources de protéines suffisantes.',
    ),
  },
];
