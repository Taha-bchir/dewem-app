'use client';

import { useState, type FormEvent } from 'react';
import {
  Badge,
  DemoNotice,
  PageHeader,
  Panel,
  inputClassName,
} from '@/components/dewem/primitives';
import { Button } from '@/components/ui/button';
import { aiConversations, aiSuggestedQuestions } from '@/lib/demo/platform';
import { useI18n } from '@/lib/demo/session';
import { localize } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { AiConversation } from '@/lib/demo/types';

type ThreadMessage = AiConversation['messages'][number];

export function AiChat() {
  const { t, lang } = useI18n();
  const copy = t.member.ai;
  const [activeId, setActiveId] = useState(aiConversations[0]?.id ?? '');
  const active = aiConversations.find((item) => item.id === activeId);

  return (
    <div className="grid gap-6">
      <PageHeader
        title={copy.title}
        description={copy.body}
        actions={<Badge tone="warning">{copy.mockLabel}</Badge>}
      />
      <DemoNotice />
      <p className="text-muted-foreground text-sm leading-relaxed">
        {copy.disclaimer}
      </p>

      <div className="grid gap-4 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <Panel title={copy.history}>
          <ul className="grid gap-1">
            {aiConversations.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  aria-current={item.id === activeId ? 'true' : undefined}
                  onClick={() => setActiveId(item.id)}
                  className={cn(
                    'focus-visible:ring-ring w-full rounded-lg px-3 py-2 text-left text-sm transition-colors focus-visible:ring-2',
                    item.id === activeId
                      ? 'bg-muted font-medium'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {localize(item.title, lang)}
                </button>
              </li>
            ))}
          </ul>
        </Panel>

        {active ? (
          <ChatThread key={active.id} conversation={active} />
        ) : (
          <p className="text-muted-foreground text-sm">{copy.noConversation}</p>
        )}
      </div>
    </div>
  );
}

function ChatThread({ conversation }: { conversation: AiConversation }) {
  const { t, lang } = useI18n();
  const copy = t.member.ai;
  const [messages, setMessages] = useState<ThreadMessage[]>(
    conversation.messages,
  );
  const [draft, setDraft] = useState('');
  const [unavailable, setUnavailable] = useState(false);

  const send = (text: string) => {
    const body = text.trim();
    if (!body) return;
    const id = `${conversation.id}-${messages.length + 1}`;
    setMessages((previous) => [
      ...previous,
      { id, role: 'user', body: { en: body, fr: body } },
    ]);
    setDraft('');
    setUnavailable(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    send(draft);
  };

  return (
    <Panel
      title={localize(conversation.title, lang)}
      description={copy.sources}
    >
      <div className="grid gap-4">
        <ol
          className="grid max-h-[24rem] gap-3 overflow-y-auto pr-1"
          aria-live="polite"
        >
          {messages.length === 0 && (
            <li className="text-muted-foreground text-sm">
              {copy.noConversation}
            </li>
          )}
          {messages.map((message) => (
            <li
              key={message.id}
              className={
                message.role === 'user'
                  ? 'ml-auto max-w-[85%]'
                  : 'mr-auto max-w-[85%]'
              }
            >
              <div
                className={
                  message.role === 'user'
                    ? 'bg-primary text-primary-foreground rounded-2xl rounded-br-sm px-4 py-2.5'
                    : 'bg-muted rounded-2xl rounded-bl-sm px-4 py-2.5'
                }
              >
                <p className="text-sm leading-relaxed">
                  {localize(message.body, lang)}
                </p>
                {message.refersToCoach && (
                  <p className="text-muted-foreground mt-2 text-xs">
                    {copy.refer}
                  </p>
                )}
              </div>
            </li>
          ))}
          {unavailable && (
            <li
              role="status"
              className="border-warning/40 bg-warning/10 mr-auto max-w-[85%] rounded-2xl rounded-bl-sm border px-4 py-2.5 text-sm"
            >
              {copy.errorMessage}
            </li>
          )}
        </ol>

        <div className="flex flex-wrap gap-2">
          {aiSuggestedQuestions.map((question) => (
            <Button
              key={question.en}
              variant="outline"
              size="sm"
              onClick={() => send(localize(question, lang))}
            >
              {localize(question, lang)}
            </Button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="grid gap-3">
          <label htmlFor="ai-input" className="text-sm font-medium">
            {copy.inputLabel}
          </label>
          <textarea
            id="ai-input"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            rows={2}
            placeholder={copy.placeholder}
            className={inputClassName + ' h-auto py-2'}
          />
          <div>
            <Button type="submit" disabled={!draft.trim()}>
              {t.common.send}
            </Button>
          </div>
        </form>
      </div>
    </Panel>
  );
}
