'use client';

import {
  DemoNotice,
  EmptyState,
  PageHeader,
  Panel,
} from '@/components/dewem/primitives';
import { TrendChart } from '@/components/dewem/trend-chart';
import { getExercise } from '@/lib/demo/exercises';
import { measurements, strengthHistory } from '@/lib/demo/health';
import { useI18n } from '@/lib/demo/session';
import { formatDate, formatNumber, formatSigned } from '@/lib/format';
import { localize } from '@/lib/i18n';

export function ProgressView() {
  const { t, lang } = useI18n();
  const copy = t.member.progress;
  const shortDate = (iso: string) =>
    formatDate(iso, lang, { day: 'numeric', month: 'short', year: undefined });

  const weightSeries = measurements.map((entry) => ({
    label: shortDate(entry.date),
    value: entry.weightKg,
  }));
  const first = measurements[0];
  const latest = measurements[measurements.length - 1];
  if (!first || !latest) return <EmptyState title={t.common.empty} />;

  const strengthExerciseId = strengthHistory[0]?.exerciseId;
  const strengthExercise = strengthExerciseId
    ? getExercise(strengthExerciseId)
    : undefined;
  const strengthSeries = strengthHistory
    .filter((entry) => entry.exerciseId === strengthExerciseId)
    .map((entry) => ({
      label: shortDate(entry.date),
      value: entry.estimatedOneRepMaxKg,
    }));

  return (
    <div className="grid gap-6">
      <PageHeader title={copy.title} description={copy.body} />
      <DemoNotice />

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title={copy.weight}
          description={`${t.member.weightChange}: ${formatSigned(latest.weightKg - first.weightKg, lang, t.common.units.kg)}`}
        >
          <TrendChart
            data={weightSeries}
            label={copy.weight}
            unit={t.common.units.kg}
            emptyText={copy.noData}
          />
        </Panel>
        <Panel
          title={copy.strength}
          description={
            strengthExercise ? localize(strengthExercise.name, lang) : undefined
          }
        >
          <TrendChart
            data={strengthSeries}
            label={copy.strength}
            unit={t.common.units.kg}
            variant="bar"
            emptyText={copy.noData}
          />
        </Panel>
      </div>

      <Panel title={copy.measurementsTitle} description={copy.measurementsBody}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <caption className="sr-only">{copy.measurementsTitle}</caption>
            <thead>
              <tr className="text-muted-foreground text-left">
                <th scope="col" className="py-2 font-medium">
                  {copy.date}
                </th>
                <th scope="col" className="py-2 font-medium">
                  {t.member.currentWeight}
                </th>
                <th scope="col" className="py-2 font-medium">
                  {copy.chest}
                </th>
                <th scope="col" className="py-2 font-medium">
                  {copy.waist}
                </th>
                <th scope="col" className="py-2 font-medium">
                  {copy.hips}
                </th>
                <th scope="col" className="py-2 font-medium">
                  {copy.arms}
                </th>
                <th scope="col" className="py-2 font-medium">
                  {copy.thighs}
                </th>
              </tr>
            </thead>
            <tbody>
              {measurements.map((entry) => (
                <tr
                  key={entry.date}
                  className="border-border border-t tabular-nums"
                >
                  <td className="py-2">{formatDate(entry.date, lang)}</td>
                  <td className="py-2">{formatNumber(entry.weightKg, lang)}</td>
                  <td className="py-2">{formatNumber(entry.chestCm, lang)}</td>
                  <td className="py-2">{formatNumber(entry.waistCm, lang)}</td>
                  <td className="py-2">{formatNumber(entry.hipsCm, lang)}</td>
                  <td className="py-2">{formatNumber(entry.armsCm, lang)}</td>
                  <td className="py-2">{formatNumber(entry.thighsCm, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel
        title={copy.photosTitle}
        description={`${copy.photosBody} ${copy.privacyNote}`}
      >
        <EmptyState title={copy.noPhotos} />
      </Panel>
    </div>
  );
}
