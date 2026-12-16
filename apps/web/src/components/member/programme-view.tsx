'use client';

import {
  Badge,
  DemoNotice,
  EmptyState,
  PageHeader,
  Panel,
} from '@/components/dewem/primitives';
import { getExercise } from '@/lib/demo/exercises';
import { getCoach, getMember, currentMemberId } from '@/lib/demo/people';
import { getProgramme } from '@/lib/demo/programmes';
import { useI18n } from '@/lib/demo/session';
import { formatDate, formatNumber } from '@/lib/format';
import { localize } from '@/lib/i18n';

export function ProgrammeView() {
  const { t, lang } = useI18n();
  const copy = t.member.training;
  const member = getMember(currentMemberId);
  const programme = member?.programmeId
    ? getProgramme(member.programmeId)
    : undefined;

  if (!programme) {
    return (
      <div className="grid gap-6">
        <PageHeader title={copy.title} description={copy.body} />
        <EmptyState title={copy.noProgramme} />
      </div>
    );
  }

  const coach = getCoach(programme.coachId);
  const currentVersion = programme.versions[programme.versions.length - 1];

  return (
    <div className="grid gap-6">
      <PageHeader
        title={localize(programme.name, lang)}
        description={localize(programme.description, lang)}
        actions={
          <Badge tone="primary">{`${copy.currentVersion}: v${currentVersion?.version ?? 1}`}</Badge>
        }
      />
      <DemoNotice />

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="border-border bg-card rounded-xl border p-4">
          <dt className="text-muted-foreground text-sm">{copy.duration}</dt>
          <dd className="font-semibold">{`${programme.durationWeeks} ${copy.weeks}`}</dd>
        </div>
        <div className="border-border bg-card rounded-xl border p-4">
          <dt className="text-muted-foreground text-sm">{copy.frequency}</dt>
          <dd className="font-semibold">{`${programme.sessionsPerWeek} ${t.member.sessionsSuffix}`}</dd>
        </div>
        <div className="border-border bg-card rounded-xl border p-4">
          <dt className="text-muted-foreground text-sm">{copy.difficulty}</dt>
          <dd className="font-semibold">
            {t.member.exercises.difficulties[programme.difficulty]}
          </dd>
        </div>
        <div className="border-border bg-card rounded-xl border p-4">
          <dt className="text-muted-foreground text-sm">{copy.coach}</dt>
          <dd className="font-semibold">{coach?.name ?? '—'}</dd>
        </div>
      </dl>

      <Panel title={copy.weekly}>
        <ol className="grid gap-4">
          {programme.days.map((day) => (
            <li
              key={day.id}
              className="border-border grid gap-2 rounded-lg border p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">{localize(day.name, lang)}</h3>
                <Badge>{day.isRest ? copy.restDay : copy.trainingDay}</Badge>
              </div>
              {!day.isRest && (
                <ul className="grid gap-2 text-sm">
                  {day.exercises.map((planned) => {
                    const exercise = getExercise(planned.exerciseId);
                    return (
                      <li key={planned.exerciseId} className="grid gap-0.5">
                        <span className="font-medium">
                          {exercise
                            ? localize(exercise.name, lang)
                            : planned.exerciseId}
                        </span>
                        <span className="text-muted-foreground tabular-nums">
                          {`${planned.sets} × ${planned.reps} · ${formatNumber(planned.restSec, lang, 0)} ${t.common.units.sec} · ${planned.tempo}`}
                        </span>
                        {planned.coachNote && (
                          <span className="text-muted-foreground">
                            {localize(planned.coachNote, lang)}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          ))}
        </ol>
      </Panel>

      <Panel title={copy.history}>
        <ul className="grid gap-3 text-sm">
          {programme.versions.map((version) => (
            <li
              key={version.version}
              className="border-border grid gap-1 border-b pb-3 last:border-0"
            >
              <p className="font-medium">{`${copy.versionLabel} ${version.version} · ${copy.publishedOn} ${formatDate(version.publishedOn, lang)}`}</p>
              <p className="text-muted-foreground">
                {localize(version.note, lang)}
              </p>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
