import { ChartNoAxesColumnIncreasing } from 'lucide-react';

import type { FeaturePreset } from '@/components/feature-preset-dial';
import { WorkspaceFeaturePage } from '@/components/workspace-feature-page';

const progressPresets: readonly FeaturePreset[] = [
  {
    id: 'strength',
    code: '01',
    label: 'STRENGTH',
    eyebrow: 'TELEMETRY // VOLUME & 1RM TRENDS',
    headline: 'Track progressive overload set by set',
    summary:
      'Compare estimated 1RM, working volume per muscle group, and session RPE across every mesocycle.',
    metrics: [
      { label: 'TREND WINDOW', value: '12 WEEKS' },
      { label: 'KEY METRIC', value: 'EST. 1RM' },
      { label: 'CONSISTENCY', value: 'WEEKLY SESSIONS' },
      { label: 'PR ALERTS', value: 'AUTO-DETECT' },
    ],
  },
  {
    id: 'measurements',
    code: '02',
    label: 'BODY METRICS',
    eyebrow: 'TELEMETRY // CIRCUMFERENCE & WEIGHT',
    headline: 'Clear rolling averages without daily noise',
    summary:
      'Monitor 7-day bodyweight trends alongside waist, chest, arm, and thigh measurements.',
    metrics: [
      { label: 'WEIGHT TREND', value: '7-DAY AVG' },
      { label: 'CHECK-INS', value: 'BI-WEEKLY' },
      { label: 'UNITS', value: 'KG / CM' },
      { label: 'COACH VIEW', value: 'LIVE SYNC' },
    ],
  },
  {
    id: 'photos',
    code: '03',
    label: 'PHOTOS',
    eyebrow: 'TELEMETRY // VISUAL TIMELINE',
    headline: 'Side-by-side transformation comparisons',
    summary:
      'Store private front, side, and back check-in photos organized by date and phase.',
    metrics: [
      { label: 'ANGLES', value: 'FRONT / SIDE / BACK' },
      { label: 'PRIVACY', value: 'PRIVATE / COACH' },
      { label: 'COMPARE', value: 'SPLIT VIEW' },
      { label: 'CADENCE', value: 'EVERY 14 DAYS' },
    ],
  },
];

export default function ProgressPage() {
  return (
    <WorkspaceFeaturePage
      code="003"
      title="Progress"
      description="Review strength gains, body measurements, and transformation timelines with precision."
      presets={progressPresets}
      presetsAriaLabel="Progress tracking view selector"
      features={['Strength trends', 'Body measurements', 'Progress photos']}
      emptyState={{
        icon: ChartNoAxesColumnIncreasing,
        title: 'No progress data yet',
        description:
          'Complete your first training sessions to unlock consistency trends and milestone tracking.',
        actionHref: '/train',
        actionLabel: 'Go to Train',
      }}
    />
  );
}
