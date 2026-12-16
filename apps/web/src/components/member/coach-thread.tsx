'use client';

import { useState, type FormEvent } from 'react';
import {
  DemoNotice,
  EmptyState,
  PageHeader,
  Panel,
  inputClassName,
} from '@/components/dewem/primitives';
import { Button } from '@/components/ui/button';
import { conversations } from '@/lib/demo/platform';
import { currentMemberId, getCoach, getMember } from '@/lib/demo/people';
import { useI18n } from '@/lib/demo/session';
import { formatDate } from '@/lib/format';
import { localize } from '@/lib/i18n';
import type { ChatMessage } from '@/lib/demo/types';

export function CoachThread() {
  const { t, lang } = useI18n();
  const copy = t.member.coach;
  const member = getMember(currentMemberId);
  const coach = member?.coachId ? getCoach(member.coachId) : undefined;
  const conversation = conversations.find(
    (item) => item.memberId === currentMemberId,
  );
  const [messages, setMessages] = useState<ChatMessage[]>(
    conversation?.messages ?? [],
  );
  const [notice, setNotice] = useState<string | null>(null);

  if (!coach || !conversation) {
    return (
      <div className="grid gap-6">
        <PageHeader title={copy.title} description={copy.body} />
        <EmptyState title={copy.noCoach} />
      </div>
    );
  }

  const handleSend = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = String(form.get('message') ?? '').trim();
    if (!body) return;
    setMessages((previous) => [
      ...previous,
      {
        id: `local-${previous.length + 1}`,
        from: 'member',
        body: { en: body, fr: body },
        time: '2026-12-09T12:00:00Z',
        status: 'sent',
      },
    ]);
    setNotice(copy.messageSent);
    event.currentTarget.reset();
  };

  return (
    <div className="grid gap-6">
      <PageHeader title={copy.title} description={copy.body} />
      <DemoNotice />

      <Panel title={coach.name} description={localize(coach.approach, lang)}>
        <p className="text-muted-foreground text-sm">
          {coach.packages.map((item) => localize(item, lang)).join(' · ')}
        </p>
      </Panel>

      <Panel title={copy.messagesTitle}>
        <ol className="grid gap-3" aria-live="polite">
          {messages.map((message) => (
            <li
              key={message.id}
              className={
                message.from === 'member'
                  ? 'ml-auto max-w-[80%]'
                  : 'mr-auto max-w-[80%]'
              }
            >
              <div
                className={
                  message.from === 'member'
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
              </p>
            </li>
          ))}
        </ol>

        <form onSubmit={handleSend} className="mt-4 grid gap-3">
          <label htmlFor="coach-message" className="sr-only">
            {copy.sendMessage}
          </label>
          <textarea
            id="coach-message"
            name="message"
            rows={3}
            placeholder={copy.placeholder}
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
    </div>
  );
}
