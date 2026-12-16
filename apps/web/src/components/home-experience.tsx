'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { WorkspaceShell } from '@/components/workspace-shell';
import { PublicFooter, PublicHeader } from '@/components/public/public-chrome';
import { HomeSections } from '@/components/public/home-sections';
import { useAccountRole } from '@/features/authorization/account-role-provider';

export function HomeExperience() {
  const { status, error, refresh, session, roles } = useAccountRole();

  if (status !== 'authenticated') {
    return (
      <div className="bg-background text-foreground flex min-h-dvh flex-col">
        <a
          href="#main-content"
          className="focus:bg-primary focus:text-primary-foreground sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:px-3 focus:py-2"
        >
          Skip to content
        </a>
        <PublicHeader />
        {status === 'error' ? (
          <div
            className="border-warning/40 bg-warning/10 mx-auto mt-4 flex w-[calc(100%-2rem)] max-w-6xl flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm"
            role="status"
          >
            <span className="min-w-0 flex-1">
              Account status is temporarily unavailable. You can continue as a
              guest or try again. {error}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void refresh()}
            >
              Try again
            </Button>
          </div>
        ) : null}
        <main id="main-content" className="flex-1">
          <HomeSections />
        </main>
        <PublicFooter />
      </div>
    );
  }

  const displayName = session?.profile?.displayName?.trim();
  const roleLabel = roles
    .map((role) => {
      switch (role) {
        case 'member':
          return 'Member';
        case 'coach':
          return 'Coach';
        case 'admin':
          return 'Administrator';
      }
    })
    .join(', ');
  const workspaceDescription = roles.includes('admin')
    ? 'Your administration workspace is ready. Use the navigation to manage your DEWEM account and platform tools.'
    : roles.includes('coach')
      ? 'Your coaching workspace is ready. Use the navigation to manage your account and coaching tools.'
      : 'Your training, nutrition, and progress tools live here. Choose a section from the navigation to get started.';
  const isMember = roles.includes('member');
  const nextStepDescription = isMember
    ? 'Use the Train tab to explore workouts or keep your account details up to date in Profile.'
    : 'Review your account profile and available workspace sections.';

  return (
    <WorkspaceShell>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 p-4 sm:p-6 lg:p-8">
        <section className="space-y-2">
          <p className="text-primary text-sm font-medium">
            {roleLabel || 'Your workspace'}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            {displayName
              ? `Welcome back, ${displayName}`
              : roleLabel
                ? `Welcome to your ${roleLabel.toLowerCase()} workspace`
                : 'Welcome to DAWEM'}
          </h1>
          <p className="text-muted-foreground max-w-2xl">
            {workspaceDescription}
          </p>
        </section>
        <section className="bg-card rounded-2xl border p-6 shadow-sm sm:p-8">
          <p className="text-muted-foreground text-sm font-medium">
            Your next step
          </p>
          <h2 className="mt-2 text-xl font-semibold">
            Build a routine that fits you
          </h2>
          <p className="text-muted-foreground mt-2 max-w-xl text-sm leading-6">
            {nextStepDescription}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {isMember ? (
              <Button asChild>
                <Link href="/train">
                  Open Train
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            ) : null}
            <Button asChild variant={isMember ? 'outline' : 'default'}>
              <Link href="/profile">
                {isMember ? 'View Profile' : 'Open Profile'}
              </Link>
            </Button>
          </div>
        </section>
      </main>
    </WorkspaceShell>
  );
}
