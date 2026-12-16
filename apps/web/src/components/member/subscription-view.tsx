'use client';

import { useState } from 'react';
import {
  Badge,
  DemoNotice,
  EmptyState,
  PageHeader,
  Panel,
} from '@/components/dewem/primitives';
import { ConfirmDialog } from '@/components/dewem/confirm-dialog';
import { Button } from '@/components/ui/button';
import { plans } from '@/lib/demo/platform';
import { currentMemberId, getMember } from '@/lib/demo/people';
import { useI18n } from '@/lib/demo/session';
import { localize } from '@/lib/i18n';

export function SubscriptionView() {
  const { t, lang } = useI18n();
  const copy = t.member.subscription;
  const member = getMember(currentMemberId);
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const current = plans.find((plan) => plan.id === member?.plan) ?? plans[0];
  if (!current) return <EmptyState title={t.common.empty} />;

  const changePlan = (name: string) =>
    setNotice(`${copy.changeDemo} (${name})`);

  return (
    <div className="grid gap-6">
      <PageHeader
        title={copy.title}
        description={copy.body}
        actions={<Badge tone="warning">{copy.sandbox}</Badge>}
      />
      <DemoNotice />

      <Panel title={copy.current} description={copy.renewalUnknown}>
        <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-start">
          <div className="grid gap-3 text-sm">
            <p className="text-lg font-semibold">
              {localize(current.name, lang)}
            </p>
            <p>
              <span className="text-muted-foreground">{copy.aiLimits}: </span>
              {current.aiMessagesPerMonth === null
                ? t.member.ai.unlimitedUsage
                : `${current.aiMessagesPerMonth} ${t.member.ai.usageLimit}`}
            </p>
            <p>
              <span className="text-muted-foreground">{copy.coaching}: </span>
              {localize(current.coaching, lang)}
            </p>
            <p>
              <span className="text-muted-foreground">
                {copy.billingState}:{' '}
              </span>
              {t.pages.billingSandbox}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => changePlan(localize(current.name, lang))}
            >
              {copy.upgrade}
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(true)}>
              {copy.cancel}
            </Button>
          </div>
        </div>
        {notice && (
          <p role="status" className="text-muted-foreground mt-4 text-sm">
            {notice}
          </p>
        )}
      </Panel>

      <Panel title={copy.included}>
        <ul className="grid gap-6 md:grid-cols-3">
          {plans.map((plan) => (
            <li key={plan.id} className="grid content-start gap-2">
              <p className="font-medium">{localize(plan.name, lang)}</p>
              <ul className="text-muted-foreground grid gap-1 text-sm">
                {plan.features.map((feature) => (
                  <li key={feature.en}>{localize(feature, lang)}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Panel>

      <ConfirmDialog
        open={confirming}
        title={copy.cancelTitle}
        body={copy.cancelBody}
        confirmLabel={copy.cancelConfirm}
        destructive
        onConfirm={() => {
          setConfirming(false);
          setNotice(copy.cancelDemo);
        }}
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}
