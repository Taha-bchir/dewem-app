'use client';

import { useState, type ReactNode } from 'react';
import {
  Badge,
  DemoNotice,
  PageHeader,
  Panel,
  StatTile,
} from '@/components/dewem/primitives';
import { TrendChart } from '@/components/dewem/trend-chart';
import { ConfirmDialog } from '@/components/dewem/confirm-dialog';
import { Button } from '@/components/ui/button';
import { exercises, muscleName } from '@/lib/demo/exercises';
import {
  auditLog,
  adminSeries,
  announcements,
  plans,
} from '@/lib/demo/platform';
import {
  coachApplications as seedApplications,
  coaches,
  members,
} from '@/lib/demo/people';
import { programmes } from '@/lib/demo/programmes';
import type { AdminSection } from '@/lib/demo/navigation';
import { useI18n } from '@/lib/demo/session';
import { formatDate, formatTime } from '@/lib/format';
import { localize } from '@/lib/i18n';
import type { CoachApplication } from '@/lib/demo/types';

export function AdminDashboard() {
  const { t, lang } = useI18n();
  const activeMembers = members.filter(
    (member) => member.status === 'active',
  ).length;
  const approvedCoaches = coaches.filter(
    (coach) => coach.status === 'approved',
  ).length;
  const pendingApplications = seedApplications.filter(
    (application) => application.status === 'pending',
  ).length;

  return (
    <div className="grid gap-6">
      <PageHeader
        title={t.admin.dashboardTitle}
        description={t.admin.dashboardBody}
      />
      <DemoNotice />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label={t.admin.totalMembers} value={members.length} />
        <StatTile label={t.admin.activeMembers} value={activeMembers} />
        <StatTile label={t.admin.approvedCoaches} value={approvedCoaches} />
        <StatTile
          label={t.admin.pendingApplications}
          value={pendingApplications}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={t.admin.memberGrowth}>
          <TrendChart
            data={adminSeries.memberGrowth}
            label={t.admin.memberGrowth}
            unit=""
            variant="area"
            emptyText={t.member.progress.noData}
          />
        </Panel>
        <Panel title={t.admin.userActivity}>
          <TrendChart
            data={adminSeries.activity}
            label={t.admin.userActivity}
            unit=""
            variant="bar"
            emptyText={t.member.progress.noData}
          />
        </Panel>
        <Panel title={t.admin.subscriptionDistribution}>
          <TrendChart
            data={adminSeries.membership}
            label={t.admin.subscriptionDistribution}
            unit=""
            variant="bar"
            emptyText={t.member.progress.noData}
          />
        </Panel>
        <Panel title={t.admin.recentActivity}>
          <ul className="grid gap-3 text-sm">
            {auditLog.slice(0, 5).map((entry) => (
              <li key={entry.id} className="grid gap-0.5">
                <span className="font-medium">
                  {localize(entry.action, lang)}
                </span>
                <span className="text-muted-foreground">
                  {entry.admin} · {formatDate(entry.timestamp, lang)}{' '}
                  {formatTime(entry.timestamp, lang)}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

const sectionTitles: Record<
  AdminSection,
  {
    title: (t: ReturnType<typeof useI18n>['t']) => string;
    body: (t: ReturnType<typeof useI18n>['t']) => string;
  }
> = {
  members: {
    title: (t) => t.admin.membersTitle,
    body: (t) => t.admin.membersBody,
  },
  coaches: {
    title: (t) => t.admin.coachesTitle,
    body: (t) => t.admin.coachesBody,
  },
  applications: {
    title: (t) => t.admin.applicationsTitle,
    body: (t) => t.admin.applicationsBody,
  },
  exercises: {
    title: (t) => t.admin.exercisesTitle,
    body: (t) => t.admin.exercisesBody,
  },
  programmes: {
    title: (t) => t.admin.programmesTitle,
    body: (t) => t.admin.programmesBody,
  },
  subscriptions: {
    title: (t) => t.admin.subscriptionsTitle,
    body: (t) => t.admin.subscriptionsBody,
  },
  announcements: {
    title: (t) => t.admin.announcementsTitle,
    body: (t) => t.admin.announcementsBody,
  },
  audit: { title: (t) => t.admin.auditTitle, body: (t) => t.admin.auditBody },
};

interface Table {
  headers: string[];
  rows: ReactNode[][];
}

export function AdminSectionView({ section }: { section: AdminSection }) {
  const { t, lang } = useI18n();
  const copy = sectionTitles[section];
  const [applications, setApplications] =
    useState<CoachApplication[]>(seedApplications);
  const [pending, setPending] = useState<{
    id: string;
    decision: 'approved' | 'rejected';
  } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const decide = () => {
    if (!pending) return;
    setApplications((previous) =>
      previous.map((application) =>
        application.id === pending.id
          ? { ...application, status: pending.decision }
          : application,
      ),
    );
    setNotice(t.admin.done);
    setPending(null);
  };

  const table = buildTable(section, lang, t, applications, (id, decision) =>
    setPending({ id, decision }),
  );

  return (
    <div className="grid gap-6">
      <PageHeader title={copy.title(t)} description={copy.body(t)} />
      <DemoNotice />
      {notice && (
        <p role="status" className="text-muted-foreground text-sm">
          {notice}
        </p>
      )}

      <div className="border-border bg-card overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-border text-muted-foreground border-b text-left">
              {table.headers.map((header) => (
                <th key={header} scope="col" className="px-4 py-3 font-medium">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((cells, rowIndex) => (
              <tr key={rowIndex} className="border-border border-t align-top">
                {cells.map((cell, cellIndex) => (
                  <td key={cellIndex} className="px-4 py-3">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={pending !== null}
        title={t.common.confirmTitle}
        body={
          pending?.decision === 'rejected'
            ? t.admin.rejectConfirm
            : t.admin.approveConfirm
        }
        confirmLabel={
          pending?.decision === 'rejected' ? t.common.reject : t.common.approve
        }
        destructive={pending?.decision === 'rejected'}
        onConfirm={decide}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}

function buildTable(
  section: AdminSection,
  lang: 'en' | 'fr',
  t: ReturnType<typeof useI18n>['t'],
  applications: CoachApplication[],
  onDecide: (id: string, decision: 'approved' | 'rejected') => void,
): Table {
  const c = t.admin.columns;
  const planName = (id: string) => {
    const plan = plans.find((item) => item.id === id);
    return plan ? localize(plan.name, lang) : id;
  };

  switch (section) {
    case 'members':
      return {
        headers: [c.name, c.email, c.plan, c.status, c.joined],
        rows: members.map((member) => [
          member.name,
          member.email,
          planName(member.plan),
          t.admin.status[member.status],
          formatDate(member.joined, lang),
        ]),
      };
    case 'coaches':
      return {
        headers: [c.name, c.specialties, c.members, c.status],
        rows: coaches.map((coach) => [
          coach.name,
          coach.specialties.map((item) => localize(item, lang)).join(', '),
          coach.memberIds.length,
          t.admin.status[coach.status],
        ]),
      };
    case 'applications':
      return {
        headers: [
          c.name,
          c.email,
          c.specialties,
          c.submitted,
          c.status,
          c.actions,
        ],
        rows: applications.map((application) => [
          application.name,
          application.email,
          application.specialties
            .map((item) => localize(item, lang))
            .join(', '),
          formatDate(application.submitted, lang),
          t.admin.status[application.status],
          application.status === 'pending' ? (
            <div key="actions" className="flex gap-2">
              <Button
                size="sm"
                onClick={() => onDecide(application.id, 'approved')}
              >
                {t.common.approve}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onDecide(application.id, 'rejected')}
              >
                {t.common.reject}
              </Button>
            </div>
          ) : (
            '—'
          ),
        ]),
      };
    case 'exercises':
      return {
        headers: [c.exercise, c.muscle, c.difficulty, c.published],
        rows: exercises.map((exercise) => [
          localize(exercise.name, lang),
          exercise.primaryMuscles[0]
            ? localize(muscleName(exercise.primaryMuscles[0]), lang)
            : t.common.empty,
          t.member.exercises.difficulties[exercise.difficulty],
          <Badge key="pub" tone={exercise.published ? 'success' : 'neutral'}>
            {exercise.published
              ? t.admin.status.published
              : t.admin.status.draft}
          </Badge>,
        ]),
      };
    case 'programmes':
      return {
        headers: [c.programme, c.type, c.version, c.status],
        rows: programmes.map((programme) => [
          localize(programme.name, lang),
          t.coachWorkspace.builder.typeOptions[programme.type],
          programme.versions.at(-1)
            ? `v${programme.versions.at(-1)?.version}`
            : '—',
          t.coachWorkspace.status[programme.status],
        ]),
      };
    case 'subscriptions':
      return {
        headers: [c.plan, c.aiLimit, c.members, c.price],
        rows: plans.map((plan) => [
          localize(plan.name, lang),
          plan.aiMessagesPerMonth === null
            ? t.member.ai.unlimitedUsage
            : `${plan.aiMessagesPerMonth}`,
          members.filter((member) => member.plan === plan.id).length,
          t.pages.priceTbd,
        ]),
      };
    case 'announcements':
      return {
        headers: [c.title, c.audience, c.published],
        rows: announcements.map((item) => [
          localize(item.title, lang),
          t.admin.audiences[item.audience],
          formatDate(item.published, lang),
        ]),
      };
    case 'audit':
      return {
        headers: [c.timestamp, c.admin, c.action, c.resource, c.details],
        rows: auditLog.map((entry) => [
          `${formatDate(entry.timestamp, lang)} ${formatTime(entry.timestamp, lang)}`,
          entry.admin,
          localize(entry.action, lang),
          entry.resource,
          localize(entry.details, lang),
        ]),
      };
  }
}
