'use client';

import Link from 'next/link';
import { Badge, PageHeader, Panel } from '@/components/dewem/primitives';
import { buttonVariants } from '@/components/ui/button';
import { useI18n } from '@/lib/demo/session';
import { plans } from '@/lib/demo/platform';
import { localize } from '@/lib/i18n';

export function PricingTable() {
  const { t, lang } = useI18n();
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 md:px-6">
      <PageHeader
        title={t.pages.pricingTitle}
        description={t.pages.pricingBody}
        actions={<Badge tone="warning">{t.pages.billingSandbox}</Badge>}
      />
      <p
        role="note"
        className="border-warning/40 bg-warning/10 rounded-lg border px-4 py-2.5 text-sm leading-relaxed"
      >
        {t.pages.billingNotice}
      </p>
      <ul className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => (
          <li key={plan.id}>
            <Panel
              title={localize(plan.name, lang)}
              className="flex h-full flex-col gap-4"
            >
              <p className="text-lg font-semibold">{t.pages.priceTbd}</p>
              <p className="text-muted-foreground text-sm">
                {plan.aiMessagesPerMonth === null
                  ? t.member.ai.unlimitedUsage
                  : `${plan.aiMessagesPerMonth} ${t.member.ai.usageLimit}`}
              </p>
              <ul className="grid gap-2 text-sm">
                {plan.features.map((feature) => (
                  <li key={feature.en}>{localize(feature, lang)}</li>
                ))}
              </ul>
              <p className="text-muted-foreground text-sm">
                {localize(plan.coaching, lang)}
              </p>
              <p className="text-muted-foreground text-sm">
                {localize(plan.analytics, lang)}
              </p>
              <Link
                href="/member/subscription"
                className={
                  buttonVariants({
                    variant: plan.id === 'free' ? 'outline' : 'default',
                  }) + ' mt-auto'
                }
              >
                {t.nav.subscription}
              </Link>
            </Panel>
          </li>
        ))}
      </ul>
    </div>
  );
}
