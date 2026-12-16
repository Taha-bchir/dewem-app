'use client';

import { useState } from 'react';
import {
  Badge,
  DemoNotice,
  PageHeader,
  Panel,
} from '@/components/dewem/primitives';
import { Button } from '@/components/ui/button';
import { notifications as seedNotifications } from '@/lib/demo/platform';
import { useI18n } from '@/lib/demo/session';
import { formatDate } from '@/lib/format';
import { localize } from '@/lib/i18n';

export function NotificationsList() {
  const { t, lang } = useI18n();
  const copy = t.member.notifications;
  const [readIds, setReadIds] = useState<Set<string>>(
    () =>
      new Set(
        seedNotifications.filter((item) => item.read).map((item) => item.id),
      ),
  );
  const [emailOn, setEmailOn] = useState(true);
  const [pushOn, setPushOn] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  const isUnread = (id: string) => !readIds.has(id);
  const unreadCount = seedNotifications.filter((item) =>
    isUnread(item.id),
  ).length;

  const markRead = (id: string) =>
    setReadIds((previous) => new Set(previous).add(id));
  const markAllRead = () =>
    setReadIds(new Set(seedNotifications.map((item) => item.id)));

  return (
    <div className="grid gap-6">
      <PageHeader
        title={copy.title}
        description={copy.body}
        actions={
          <>
            <Badge
              tone={unreadCount > 0 ? 'primary' : 'neutral'}
            >{`${copy.unread}: ${unreadCount}`}</Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={markAllRead}
              disabled={unreadCount === 0}
            >
              {t.common.markAllRead}
            </Button>
          </>
        }
      />
      <DemoNotice />

      <ul className="grid gap-3">
        {seedNotifications.map((item) => (
          <li key={item.id}>
            <Panel>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="grid gap-1">
                  <p className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
                    {copy.types[item.kind]}
                  </p>
                  <p className="font-medium">
                    {isUnread(item.id) && (
                      <span className="sr-only">{copy.unread}: </span>
                    )}
                    {localize(item.title, lang)}
                  </p>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {localize(item.body, lang)}
                  </p>
                  <p className="text-subtle text-xs">
                    {formatDate(item.time, lang)}
                  </p>
                </div>
                {isUnread(item.id) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => markRead(item.id)}
                  >
                    {t.common.markRead}
                  </Button>
                )}
              </div>
            </Panel>
          </li>
        ))}
      </ul>

      <Panel title={copy.preferences} description={copy.prefsBody}>
        <form
          className="grid gap-3 text-sm"
          onSubmit={(event) => {
            event.preventDefault();
            setNotice(copy.saved);
          }}
        >
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={emailOn}
              onChange={(event) => setEmailOn(event.target.checked)}
              className="size-4 accent-[var(--primary)]"
            />
            {copy.prefEmail}
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={pushOn}
              onChange={(event) => setPushOn(event.target.checked)}
              className="size-4 accent-[var(--primary)]"
            />
            {copy.prefPush}
          </label>
          <div className="flex items-center gap-3">
            <Button type="submit" variant="outline" size="sm">
              {t.common.save}
            </Button>
            {notice && (
              <p role="status" className="text-muted-foreground">
                {notice}
              </p>
            )}
          </div>
        </form>
      </Panel>
    </div>
  );
}
