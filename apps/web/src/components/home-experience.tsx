'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChartNoAxesColumnIncreasing,
  Dumbbell,
  UserRound,
  Utensils,
} from 'lucide-react';

import { LandingPage } from '@/components/landing-page';
import {
  DitherText,
  ScrollReveal,
  TickDial,
  type TickDialOption,
} from '@/components/precision-motion';
import { Button } from '@/components/ui/button';
import { WorkspaceShell } from '@/components/workspace-shell';
import { AuthPageLoading } from '@/features/auth/auth-page-loading';
import { useAccountRole } from '@/features/authorization/account-role-provider';

type DailyFocusPreset = TickDialOption & {
  title: string;
  description: string;
  target: string;
  ctaHref: string;
  ctaLabel: string;
};

const dailyFocusPresets = [
  {
    id: 'train',
    code: '01',
    label: 'BODY MAP',
    title: 'Target muscles with precision',
    description:
      'Open Train to select muscle groups, filter by your equipment, and prepare your working sets.',
    target: 'TRAIN // ANATOMY & SETS',
    ctaHref: '/train',
    ctaLabel: 'Open Train',
  },
  {
    id: 'nutrition',
    code: '02',
    label: 'MACROS',
    title: 'Align daily fuel & regimes',
    description:
      'Review nutrition regimes, log meals quickly, and keep protein and calorie targets locked in.',
    target: 'FUEL // CALORIES & PROTEIN',
    ctaHref: '/nutrition',
    ctaLabel: 'Open Nutrition',
  },
  {
    id: 'progress',
    code: '03',
    label: 'PROGRESS',
    title: 'Track strength & measurements',
    description:
      'Monitor weekly volume, body trends, and strength milestones as your transformation builds.',
    target: 'LOG // CHARTS & PHOTOS',
    ctaHref: '/progress',
    ctaLabel: 'Open Progress',
  },
] as const satisfies readonly DailyFocusPreset[];

const workspaceModules = [
  {
    code: '001',
    title: 'Train & Body Map',
    description: 'Muscle-tap exercise selection, form cues, and workout logs.',
    href: '/train',
    icon: Dumbbell,
    accent: false,
  },
  {
    code: '002',
    title: 'Smart Nutrition',
    description: 'Rated food regimes, meal logging, and macro alignment.',
    href: '/nutrition',
    icon: Utensils,
    accent: true,
  },
  {
    code: '003',
    title: 'Progress & PRs',
    description: 'Strength charts, measurements, and transformation logs.',
    href: '/progress',
    icon: ChartNoAxesColumnIncreasing,
    accent: false,
  },
  {
    code: '004',
    title: 'Account & Profile',
    description: 'Display identity, active roles, and coaching readiness.',
    href: '/profile',
    icon: UserRound,
    accent: false,
  },
] as const;

export function HomeExperience() {
  const { status, session, error, refresh } = useAccountRole();
  const [focusId, setFocusId] = useState<string>(dailyFocusPresets[0].id);

  if (status === 'loading') {
    return <AuthPageLoading label="Loading DAWEM" />;
  }

  if (status !== 'authenticated') {
    return (
      <LandingPage
        sessionNotice={status === 'error' ? error : null}
        onRetrySession={status === 'error' ? () => void refresh() : undefined}
      />
    );
  }

  const displayName = session?.profile?.displayName?.trim();
  const activePreset =
    dailyFocusPresets.find((preset) => preset.id === focusId) ??
    dailyFocusPresets[0];

  return (
    <WorkspaceShell>
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 p-4 sm:p-6 lg:p-8">
        <section className="border-border bg-card border p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-primary font-mono text-xs font-semibold uppercase tracking-[0.16em]">
              <DitherText
                text="001 // COMMAND WORKSPACE"
                triggerOnMount
                durationMs={340}
              />
            </p>
            <span className="text-muted-foreground font-mono text-[11px] uppercase tracking-[0.14em]">
              STATUS // READY
            </span>
          </div>
          <h1 className="mt-4 text-3xl font-bold uppercase tracking-tight sm:text-4xl">
            <DitherText
              text={
                displayName
                  ? `WELCOME BACK, ${displayName}`
                  : 'WELCOME TO DAWEM'
              }
              triggerOnMount
              durationMs={420}
              showCursor
            />
          </h1>
          <p className="text-muted-foreground mt-3 max-w-2xl text-sm leading-6 sm:text-base">
            Your training, nutrition, and progress instruments are ready. Select
            a focus preset below or jump straight into a module.
          </p>
        </section>

        <section className="space-y-0">
          <TickDial
            options={dailyFocusPresets}
            value={activePreset.id}
            onChange={setFocusId}
            ariaLabel="Daily workspace focus"
          />
          <div
            key={activePreset.id}
            className="animate-precision-enter border-border bg-card relative flex flex-col justify-between gap-6 overflow-hidden border-x border-b p-6 sm:flex-row sm:items-center sm:p-8"
          >
            <div
              aria-hidden="true"
              className="bg-primary/20 animate-scan-sweep pointer-events-none absolute inset-x-0 top-0 h-14 blur-md"
            />
            <div className="space-y-2">
              <p className="text-primary font-mono text-[11px] font-semibold uppercase tracking-[0.16em]">
                <DitherText
                  text={activePreset.target}
                  scrambleKey={activePreset.id}
                  durationMs={420}
                />
              </p>
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                <DitherText
                  text={activePreset.title}
                  scrambleKey={activePreset.id}
                  durationMs={460}
                />
              </h2>
              <p className="text-muted-foreground max-w-xl text-sm leading-6">
                {activePreset.description}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <Button
                asChild
                className="rounded-full font-mono text-xs uppercase tracking-[0.12em]"
              >
                <Link href={activePreset.ctaHref}>
                  {activePreset.ctaLabel}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="rounded-full font-mono text-xs uppercase tracking-[0.12em]"
              >
                <Link href="/profile">View Profile</Link>
              </Button>
            </div>
          </div>
        </section>

        <ScrollReveal>
          <section className="border-border grid border sm:grid-cols-2 lg:grid-cols-4">
            {workspaceModules.map((mod, index) => {
              const Icon = mod.icon;
              return (
                <Link
                  key={mod.href}
                  href={mod.href}
                  className={
                    mod.accent
                      ? 'bg-primary text-primary-foreground border-border group flex flex-col justify-between border-b p-5 transition-opacity hover:opacity-95 sm:border-r lg:border-b-0'
                      : `bg-card hover:bg-muted/50 border-border group flex flex-col justify-between border-b p-5 transition-colors ${index < 3 ? 'sm:border-r' : ''} lg:border-b-0`
                  }
                >
                  <div>
                    <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em]">
                      <span
                        className={
                          mod.accent
                            ? 'text-primary-foreground/85'
                            : 'text-muted-foreground'
                        }
                      >
                        {mod.code}
                      </span>
                      <Icon
                        className={
                          mod.accent
                            ? 'size-4'
                            : 'text-primary size-4 transition-transform duration-200 group-hover:scale-110'
                        }
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="mt-5 font-semibold tracking-tight">
                      <DitherText
                        text={mod.title}
                        replayOnHover
                        durationMs={360}
                      />
                    </h3>
                    <p
                      className={
                        mod.accent
                          ? 'text-primary-foreground/85 mt-2 text-xs leading-5'
                          : 'text-muted-foreground mt-2 text-xs leading-5'
                      }
                    >
                      {mod.description}
                    </p>
                  </div>
                  <div className="mt-6 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em]">
                    <span>Open module</span>
                    <ArrowRight
                      className="size-3 transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              );
            })}
          </section>
        </ScrollReveal>
      </main>
    </WorkspaceShell>
  );
}
