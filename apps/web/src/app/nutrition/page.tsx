import { Utensils } from 'lucide-react';

import type { FeaturePreset } from '@/components/feature-preset-dial';
import { WorkspaceFeaturePage } from '@/components/workspace-feature-page';

const nutritionPresets: readonly FeaturePreset[] = [
  {
    id: 'cut',
    code: '01',
    label: 'FAT LOSS',
    eyebrow: 'REGIME // HIGH-PROTEIN DEFICIT',
    headline: 'Steady fat reduction without strength loss',
    summary:
      'Prioritizes satiating whole foods, high protein retention, and pre/post-training carbohydrate timing.',
    metrics: [
      { label: 'DAILY TARGET', value: '2,050 KCAL' },
      { label: 'PROTEIN', value: '185G / DAY' },
      { label: 'CARBS', value: '190G / DAY' },
      { label: 'FATS', value: '60G / DAY' },
    ],
  },
  {
    id: 'maintain',
    code: '02',
    label: 'RECOMP',
    eyebrow: 'REGIME // ENERGY BALANCE',
    headline: 'Fuel performance while tightening body composition',
    summary:
      'Balanced macro distribution built around consistent training output, hydration, and micronutrient density.',
    metrics: [
      { label: 'DAILY TARGET', value: '2,450 KCAL' },
      { label: 'PROTEIN', value: '175G / DAY' },
      { label: 'CARBS', value: '275G / DAY' },
      { label: 'FATS', value: '72G / DAY' },
    ],
  },
  {
    id: 'bulk',
    code: '03',
    label: 'LEAN GAIN',
    eyebrow: 'REGIME // CONTROLLED SURPLUS',
    headline: 'Support hypertrophy with minimal fat gain',
    summary:
      'Modest caloric surplus paired with progressive overload and steady weekly weight-trend monitoring.',
    metrics: [
      { label: 'DAILY TARGET', value: '2,800 KCAL' },
      { label: 'PROTEIN', value: '180G / DAY' },
      { label: 'CARBS', value: '350G / DAY' },
      { label: 'FATS', value: '76G / DAY' },
    ],
  },
];

export default function NutritionPage() {
  return (
    <WorkspaceFeaturePage
      code="002"
      title="Nutrition"
      description="Compare calorie & macro regimes, build healthy eating habits, and keep meal logs aligned with your goal."
      presets={nutritionPresets}
      presetsAriaLabel="Nutrition regime selector"
      features={['Meal journal', 'Rated food regimes', 'Macro targets']}
      emptyState={{
        icon: Utensils,
        title: 'No nutrition entries yet',
        description:
          'Your daily meals and habit notes will appear here as soon as nutrition tracking goes live.',
        actionHref: '/profile',
        actionLabel: 'Review your profile',
      }}
    />
  );
}
