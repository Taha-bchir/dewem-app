'use client';

import { useMemo, useState, type FormEvent } from 'react';
import {
  Badge,
  DemoNotice,
  EmptyState,
  PageHeader,
  Panel,
  ProgressBar,
  StatTile,
  inputClassName,
} from '@/components/dewem/primitives';
import { Button } from '@/components/ui/button';
import { demoAttentionBefore, demoToday } from '@/lib/demo/clock';
import { calendarEvents, conversations } from '@/lib/demo/platform';
import {
  currentCoachId,
  getCoach,
  getMember,
  members,
} from '@/lib/demo/people';
import { programmes, workoutLogs } from '@/lib/demo/programmes';
import { useI18n } from '@/lib/demo/session';
import { formatDate } from '@/lib/format';
import { localize } from '@/lib/i18n';
import type { ChatMessage } from '@/lib/demo/types';

function useAssignedMembers() {
  return useMemo(
    () => members.filter((member) => member.coachId === currentCoachId),
    [],
  );
}

export function CoachDashboard() {
  const { t, lang } = useI18n();
  const coach = getCoach(currentCoachId);
  const assigned = useAssignedMembers();
  if (!coach) return <EmptyState title={t.common.empty} />;

  const assignedIds = new Set(assigned.map((member) => member.id));
  const attention = assigned.filter(
    (member) => member.lastActivity < demoAttentionBefore,
  );
  const recentCompleted = workoutLogs
    .filter(
      (log) => assignedIds.has(log.memberId) && log.status === 'completed',
    )
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);
  const upcomingCheckins = calendarEvents.filter(
    (event) =>
      event.kind === 'checkin' &&
      assignedIds.has(event.memberId ?? '') &&
      event.date >= demoToday,
  ).length;

  return (
    <div className="grid gap-6">
      <PageHeader
        title={t.coachWorkspace.dashboardTitle}
        description={t.coachWorkspace.dashboardBody}
      />
      <DemoNotice />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label={t.coachWorkspace.assigned} value={assigned.length} />
        <StatTile label={t.coachWorkspace.checkins} value={upcomingCheckins} />
        <StatTile label={t.coachWorkspace.attention} value={attention.length} />
        <StatTile
          label={t.coachWorkspace.pending}
          value={
            assigned.filter((member) => member.relationship === 'pending')
              .length
          }
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title={t.coachWorkspace.attention}>
          {attention.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {t.coachWorkspace.noAttention}
            </p>
          ) : (
            <ul className="grid gap-2 text-sm">
              {attention.map((member) => (
                <li key={member.id} className="flex justify-between gap-3">
                  <span>{member.name}</span>
                  <span className="text-muted-foreground">
                    {formatDate(member.lastActivity, lang)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={t.coachWorkspace.recentWorkouts}>
          {recentCompleted.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {t.coachWorkspace.noWorkouts}
            </p>
          ) : (
            <ul className="grid gap-2 text-sm">
              {recentCompleted.map((log) => (
                <li key={log.id} className="flex justify-between gap-3">
                  <span>
                    {getMember(log.memberId)?.name} ·{' '}
                    {localize(log.dayName, lang)}
                  </span>
                  <span className="text-muted-foreground">
                    {formatDate(log.date, lang)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

export function MembersDirectory() {
  const { t, lang } = useI18n();
  const assigned = useAssignedMembers();
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();
  const visible = assigned.filter(
    (member) => !needle || member.name.toLowerCase().includes(needle),
  );

  return (
    <div className="grid gap-6">
      <PageHeader
        title={t.coachWorkspace.membersTitle}
        description={t.coachWorkspace.membersBody}
      />
      <DemoNotice />

      <div className="grid max-w-sm gap-1.5">
        <label htmlFor="member-search" className="text-sm font-medium">
          {t.coachWorkspace.memberSearch}
        </label>
        <input
          id="member-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className={inputClassName}
        />
      </div>

      {visible.length === 0 ? (
        <EmptyState title={t.coachWorkspace.noMembers} />
      ) : (
        <ul className="grid gap-3">
          {visible.map((member) => (
            <li key={member.id}>
              <Panel>
                <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
                  <div className="grid gap-1">
                    <p className="font-medium">{member.name}</p>
                    <p className="text-muted-foreground text-sm">
                      {t.member.onboarding.goals[member.goal]} ·{' '}
                      {t.admin.status[member.relationship]} ·{' '}
                      {formatDate(member.lastActivity, lang)}
                    </p>
                  </div>
                  <div className="md:w-56">
                    <ProgressBar
                      value={member.progressPct}
                      label={t.coachWorkspace.progressIndicator}
                    />
                  </div>
                </div>
              </Panel>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ProgrammesList() {
  const { t, lang } = useI18n();
  const mine = programmes.filter(
    (programme) => programme.coachId === currentCoachId,
  );

  return (
    <div className="grid gap-6">
      <PageHeader
        title={t.coachWorkspace.programmesTitle}
        description={t.coachWorkspace.programmesBody}
      />
      <DemoNotice />

      {mine.length === 0 ? (
        <EmptyState title={t.coachWorkspace.noProgrammes} />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {mine.map((programme) => {
            const latest = programme.versions[programme.versions.length - 1];
            return (
              <li key={programme.id}>
                <Panel
                  title={localize(programme.name, lang)}
                  description={localize(programme.description, lang)}
                  action={
                    <Badge>{t.coachWorkspace.status[programme.status]}</Badge>
                  }
                >
                  <dl className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <dt className="text-muted-foreground">
                        {t.coachWorkspace.builder.typeOptions[programme.type]}
                      </dt>
                    </div>
                    <div>
                      <dt className="sr-only">{t.admin.columns.version}</dt>
                      <dd className="tabular-nums">{`v${latest?.version ?? 1}`}</dd>
                    </div>
                  </dl>
                </Panel>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function MessagesWorkspace() {
  const { t } = useI18n();
  const assignedIds = new Set(useAssignedMembers().map((member) => member.id));
  const threads = conversations.filter((conversation) =>
    assignedIds.has(conversation.memberId),
  );
  const [activeId, setActiveId] = useState(threads[0]?.id ?? '');
  const active = threads.find((thread) => thread.id === activeId);

  return (
    <div className="grid gap-6">
      <PageHeader
        title={t.coachWorkspace.messagesTitle}
        description={t.coachWorkspace.messagesBody}
      />
      <DemoNotice />

      {threads.length === 0 ? (
        <EmptyState title={t.coachWorkspace.noMessages} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <Panel title={t.coachWorkspace.conversations}>
            <ul className="grid gap-1">
              {threads.map((thread) => (
                <li key={thread.id}>
                  <button
                    type="button"
                    aria-current={thread.id === activeId ? 'true' : undefined}
                    onClick={() => setActiveId(thread.id)}
                    className={
                      thread.id === activeId
                        ? 'bg-muted w-full rounded-lg px-3 py-2 text-left text-sm font-medium'
                        : 'text-muted-foreground hover:text-foreground w-full rounded-lg px-3 py-2 text-left text-sm'
                    }
                  >
                    {getMember(thread.memberId)?.name}
                  </button>
                </li>
              ))}
            </ul>
          </Panel>
          {active && (
            <CoachThreadView
              key={active.id}
              initialMessages={active.messages}
            />
          )}
        </div>
      )}
    </div>
  );
}

function CoachThreadView({
  initialMessages,
}: {
  initialMessages: ChatMessage[];
}) {
  const { t, lang } = useI18n();
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSend = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = String(
      new FormData(event.currentTarget).get('reply') ?? '',
    ).trim();
    if (!body) return;
    setMessages((previous) => [
      ...previous,
      {
        id: `coach-${previous.length + 1}`,
        from: 'coach',
        body: { en: body, fr: body },
        time: '2026-12-09T12:00:00Z',
        status: 'sent',
      },
    ]);
    setNotice(t.coachWorkspace.messageQueued);
    event.currentTarget.reset();
  };

  return (
    <Panel title={t.member.coach.messagesTitle}>
      <ol className="grid gap-3" aria-live="polite">
        {messages.map((message) => (
          <li
            key={message.id}
            className={
              message.from === 'coach'
                ? 'ml-auto max-w-[80%]'
                : 'mr-auto max-w-[80%]'
            }
          >
            <div
              className={
                message.from === 'coach'
                  ? 'bg-primary text-primary-foreground rounded-2xl rounded-br-sm px-4 py-2.5'
                  : 'bg-muted rounded-2xl rounded-bl-sm px-4 py-2.5'
              }
            >
              <p className="text-sm leading-relaxed">
                {localize(message.body, lang)}
              </p>
            </div>
            <p className="text-muted-foreground mt-1 text-xs">
              {formatDate(message.time, lang)}
              {message.status ? ` · ${t.coachWorkspace[message.status]}` : ''}
            </p>
          </li>
        ))}
      </ol>
      <form onSubmit={handleSend} className="mt-4 grid gap-3">
        <label htmlFor="coach-reply" className="sr-only">
          {t.member.coach.sendMessage}
        </label>
        <textarea
          id="coach-reply"
          name="reply"
          rows={3}
          placeholder={t.member.coach.placeholder}
          className={inputClassName + ' h-auto py-2'}
        />
        <div className="flex items-center gap-3">
          <Button type="submit">{t.common.send}</Button>
          {notice && (
            <p role="status" className="text-muted-foreground text-sm">
              {notice}
            </p>
          )}
        </div>
      </form>
    </Panel>
  );
}

export function ProgressSummary({
  value,
  label,
}: {
  value: number;
  label: string;
}) {
  return <ProgressBar value={value} label={label} />;
}
