'use client';

import { useMemo } from 'react';
import {
  Badge,
  DemoNotice,
  EmptyState,
  PageHeader,
  Panel,
} from '@/components/dewem/primitives';
import { currentMemberId } from '@/lib/demo/people';
import { workoutLogs } from '@/lib/demo/programmes';
import { useI18n } from '@/lib/demo/session';
import { formatDate, formatNumber } from '@/lib/format';
import { localize } from '@/lib/i18n';
import type { WorkoutLog } from '@/lib/demo/types';

const statusTone: Record<
  WorkoutLog['status'],
  'success' | 'warning' | 'info' | 'neutral'
> = {
  completed: 'success',
  partial: 'warning',
  planned: 'info',
  skipped: 'neutral',
};

export function WorkoutHistory() {
  const { t, lang } = useI18n();
  const copy = t.member.workouts;
  const logs = useMemo(
    () =>
      workoutLogs
        .filter((log) => log.memberId === currentMemberId)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [],
  );

  return (
    <div className="grid gap-6">
      <PageHeader title={copy.title} description={copy.body} />
      <DemoNotice />

      {logs.length === 0 ? (
        <EmptyState title={copy.emptyTitle} body={copy.emptyBody} />
      ) : (
        <ul className="grid gap-3">
          {logs.map((log) => (
            <li key={log.id}>
              <Panel>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="grid gap-1">
                    <p className="font-medium">{localize(log.dayName, lang)}</p>
                    <p className="text-muted-foreground text-sm">
                      {formatDate(log.date, lang, {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                      })}
                    </p>
                  </div>
                  <Badge tone={statusTone[log.status]}>
                    {copy.status[log.status]}
                  </Badge>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                  <div>
                    <dt className="text-muted-foreground">{copy.duration}</dt>
                    <dd className="tabular-nums">{`${log.durationMin} ${t.common.units.min}`}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">{copy.sets}</dt>
                    <dd className="tabular-nums">{`${log.setsDone} / ${log.setsTotal}`}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">{copy.volume}</dt>
                    <dd className="tabular-nums">{`${formatNumber(log.volumeKg, lang, 0)} ${t.common.units.kg}`}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">{copy.feedback}</dt>
                    <dd className="tabular-nums">
                      {log.effort === null ? '—' : `${log.effort} / 10`}
                    </dd>
                  </div>
                </dl>
              </Panel>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
