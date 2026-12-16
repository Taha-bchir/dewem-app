import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { ArrowRight } from 'lucide-react';

import {
  FeaturePresetDial,
  type FeaturePreset,
} from '@/components/feature-preset-dial';
import { DitherText, ScrollReveal } from '@/components/precision-motion';
import { EmptyState } from '@/components/state-feedback';
import { Button } from '@/components/ui/button';
import { WorkspaceShell } from '@/components/workspace-shell';
import { cn } from '@/lib/utils';

type WorkspaceFeaturePageProps = {
  code?: string;
  title: string;
  description: string;
  features: string[];
  presets?: readonly FeaturePreset[];
  presetsAriaLabel?: string;
  emptyState?: {
    icon: LucideIcon;
    title: string;
    description: string;
    actionHref?: string;
    actionLabel?: string;
  };
};

export function WorkspaceFeaturePage({
  code = 'MODULE',
  title,
  description,
  features,
  presets,
  presetsAriaLabel = 'Select module preset',
  emptyState,
}: WorkspaceFeaturePageProps) {
  return (
    <WorkspaceShell>
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 p-4 sm:p-6 lg:p-8">
        <section className="border-border bg-card border p-6 sm:p-8">
          <p className="text-primary font-mono text-xs font-semibold uppercase tracking-[0.16em]">
            <DitherText
              text={`${code} // DAWEM WORKSPACE`}
              triggerOnMount
              durationMs={340}
            />
          </p>
          <h1 className="mt-3 text-3xl font-bold uppercase tracking-tight sm:text-4xl">
            <DitherText
              text={title}
              triggerOnMount
              durationMs={380}
              showCursor
            />
          </h1>
          <p className="text-muted-foreground mt-3 max-w-2xl text-sm leading-6 sm:text-base">
            {description}
          </p>
        </section>

        {presets && presets.length > 0 ? (
          <FeaturePresetDial presets={presets} ariaLabel={presetsAriaLabel} />
        ) : null}

        {emptyState ? (
          <ScrollReveal>
            <EmptyState
              icon={emptyState.icon}
              title={emptyState.title}
              description={emptyState.description}
              action={
                emptyState.actionHref && emptyState.actionLabel ? (
                  <Button
                    asChild
                    className="rounded-full font-mono text-xs uppercase tracking-[0.12em]"
                  >
                    <Link href={emptyState.actionHref}>
                      {emptyState.actionLabel}
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                ) : undefined
              }
            />
          </ScrollReveal>
        ) : null}

        {features.length > 0 ? (
          <ScrollReveal>
            <section
              className={cn(
                'border-border grid border',
                features.length >= 3 ? 'md:grid-cols-3' : 'sm:grid-cols-2',
              )}
            >
              {features.map((feature, index) => (
                <article
                  key={feature}
                  className={cn(
                    'border-border flex flex-col justify-between p-6',
                    index === 1
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-card',
                    index < features.length - 1 &&
                      (features.length >= 3
                        ? 'border-b md:border-b-0 md:border-r'
                        : 'border-b sm:border-b-0 sm:border-r'),
                  )}
                >
                  <div>
                    <span
                      className={cn(
                        'font-mono text-[11px] font-semibold uppercase tracking-[0.15em]',
                        index === 1
                          ? 'text-primary-foreground/85'
                          : 'text-primary',
                      )}
                    >
                      {`00${index + 1} // PLANNED MODULE`}
                    </span>
                    <h2 className="mt-4 text-lg font-bold tracking-tight">
                      {feature}
                    </h2>
                    <p
                      className={cn(
                        'mt-2 text-sm leading-6',
                        index === 1
                          ? 'text-primary-foreground/85'
                          : 'text-muted-foreground',
                      )}
                    >
                      Prepared to connect directly once the corresponding API
                      endpoint goes live.
                    </p>
                  </div>
                </article>
              ))}
            </section>
          </ScrollReveal>
        ) : null}
      </main>
    </WorkspaceShell>
  );
}
