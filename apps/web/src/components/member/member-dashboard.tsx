'use client';

import Link from 'next/link';
import {
  Badge,
  DemoNotice,
  EmptyState,
  PageHeader,
  Panel,
  ProgressBar,
  StatTile,
} from '@/components/dewem/primitives';
import { buttonVariants } from '@/components/ui/button';
import { demoToday, demoWeekStart } from '@/lib/demo/clock';
import { measurements, mealsToday, nutritionTargets } from '@/lib/demo/health';
import { calendarEvents, notifications } from '@/lib/demo/platform';
import { currentMemberId, getCoach, getMember } from '@/lib/demo/people';
import { getProgramme, workoutLogs } from '@/lib/demo/programmes';
import { useI18n } from '@/lib/demo/session';
import { formatDate, formatNumber, formatSigned } from '@/lib/format';
import { localize } from '@/lib/i18n';

export function MemberDashboard() {
  const { t, lang } = useI18n();
  const member = getMember(currentMemberId);
  if (!member) return <EmptyState title={t.common.empty} />;

  const firstMeasurement = measurements[0];
  const latestMeasurement = measurements.at(-1);
  if (!firstMeasurement || !latestMeasurement)
    return <EmptyState title={t.common.empty} />;

  const logs = workoutLogs.filter((log) => log.memberId === member.id);
  const weekCompleted = logs.filter(
    (log) =>
      log.status === 'completed' &&
      log.date >= demoWeekStart &&
      log.date <= demoToday,
  );
  const weekMinutes = weekCompleted.reduce(
    (sum, log) => sum + log.durationMin,
    0,
  );
  const programme = member.programmeId
    ? getProgramme(member.programmeId)
    : undefined;
  const weeklyTarget = programme?.sessionsPerWeek ?? 0;
  const consistency =
    weeklyTarget > 0 ? (weekCompleted.length / weeklyTarget) * 100 : 0;
  const todayLog = logs.find((log) => log.date === demoToday);
  const weightChange = latestMeasurement.weightKg - firstMeasurement.weightKg;
  const kcalLogged = mealsToday.reduce(
    (sum, meal) => sum + (meal.kcal ?? 0),
    0,
  );
  const coach = member.coachId ? getCoach(member.coachId) : undefined;
  const upcoming = calendarEvents
    .filter((event) => event.memberId === member.id && event.date >= demoToday)
    .slice(0, 3);

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={member.name}
        title={t.member.dashboardTitle}
        description={t.member.dashboardBody}
      />
      <DemoNotice />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label={t.member.sessionsDone}
          value={weekCompleted.length}
          hint={`${t.member.weeklyTarget}: ${weeklyTarget}`}
        />
        <StatTile
          label={t.member.minutesDone}
          value={`${formatNumber(weekMinutes, lang, 0)} ${t.common.units.min}`}
        />
        <StatTile
          label={t.member.currentWeight}
          value={`${formatNumber(latestMeasurement.weightKg, lang)} ${t.common.units.kg}`}
          hint={`${t.member.weightChange}: ${formatSigned(weightChange, lang, t.common.units.kg)}`}
        />
        <StatTile
          label={t.member.caloriesRemaining}
          value={`${formatNumber(nutritionTargets.kcal - kcalLogged, lang, 0)} ${t.common.units.kcal}`}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title={t.member.todayWorkout}>
          {todayLog ? (
            <div className="grid gap-3">
              <p className="font-medium">{localize(todayLog.dayName, lang)}</p>
              <div className="flex flex-wrap gap-2">
                <Badge tone="info">
                  {t.member.workouts.status[todayLog.status]}
                </Badge>
                <Badge>{`${todayLog.durationMin} ${t.common.units.min}`}</Badge>
              </div>
              <Link
                href="/member/workouts"
                className={buttonVariants({
                  size: 'sm',
                  className: 'justify-self-start',
                })}
              >
                {t.member.viewWorkout}
              </Link>
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">
              {t.member.noWorkoutToday}
            </p>
          )}
        </Panel>

        <Panel title={t.member.weeklyActivity}>
          <ProgressBar value={consistency} label={t.member.consistency} />
          <p className="text-muted-foreground mt-3 text-sm">
            {weekCompleted.length} {t.member.sessionsSuffix}
          </p>
        </Panel>

        <Panel title={t.member.nutritionSummary}>
          <ul className="grid gap-2 text-sm">
            <li className="flex justify-between">
              <span className="text-muted-foreground">
                {t.member.nutrition.calories}
              </span>
              <span className="tabular-nums">
                {formatNumber(kcalLogged, lang, 0)} /{' '}
                {formatNumber(nutritionTargets.kcal, lang, 0)}{' '}
                {t.common.units.kcal}
              </span>
            </li>
            <li className="flex justify-between">
              <span className="text-muted-foreground">
                {t.member.mealsLogged}
              </span>
              <span className="tabular-nums">{mealsToday.length}</span>
            </li>
          </ul>
          <p className="text-muted-foreground mt-3 text-xs">
            {t.member.nutrition.dailyTotalsEmpty}
          </p>
        </Panel>

        <Panel
          title={t.member.coachSection}
          action={
            <Link
              href="/member/coach"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              {t.member.contactCoach}
            </Link>
          }
        >
          {coach ? (
            <p className="font-medium">{coach.name}</p>
          ) : (
            <p className="text-muted-foreground text-sm">
              {t.member.coach.noCoach}
            </p>
          )}
        </Panel>

        <Panel title={t.member.upcoming}>
          {upcoming.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {t.member.calendar.nothing}
            </p>
          ) : (
            <ul className="grid gap-2 text-sm">
              {upcoming.map((event) => (
                <li key={event.id} className="flex justify-between gap-3">
                  <span>{localize(event.title, lang)}</span>
                  <span className="text-muted-foreground shrink-0">
                    {formatDate(event.date, lang)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title={t.nav.notifications}
          action={
            <Link
              href="/member/notifications"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              {t.common.viewAll}
            </Link>
          }
        >
          <ul className="grid gap-2 text-sm">
            {notifications.slice(0, 3).map((item) => (
              <li key={item.id} className="flex items-start gap-2">
                {!item.read && (
                  <span
                    aria-label={t.member.notifications.unread}
                    className="bg-primary mt-1.5 size-2 shrink-0 rounded-full"
                  />
                )}
                <span>{localize(item.title, lang)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title={t.member.assistant} description={t.member.ai.body}>
        <Link
          href="/member/ai"
          className={buttonVariants({ variant: 'outline' })}
        >
          {t.member.openChat}
        </Link>
      </Panel>
    </div>
  );
}
