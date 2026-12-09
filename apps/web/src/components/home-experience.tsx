'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { WorkspaceShell } from '@/components/workspace-shell';
import { AuthPageLoading } from '@/features/auth/auth-page-loading';
import { useAccountRole } from '@/features/authorization/account-role-provider';
import { WelcomeExperience } from '@/features/onboarding/first-visit-gate';

export function HomeExperience() {
  const { status, session } = useAccountRole();

  if (status === 'loading') {
    return <AuthPageLoading label="Loading DAWEM" />;
  }

  if (status !== 'authenticated') {
    return <WelcomeExperience />;
  }

  const displayName = session?.profile?.displayName?.trim();

  return (
    <WorkspaceShell>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 p-4 sm:p-6 lg:p-8">
        <section className="space-y-2">
          <p className="text-primary text-sm font-medium">Your workspace</p>
          <h1 className="text-3xl font-semibold tracking-tight">
            {displayName ? `Welcome back, ${displayName}` : 'Welcome to DAWEM'}
          </h1>
          <p className="text-muted-foreground max-w-2xl">
            Your training, nutrition, and progress tools live here. Choose a
            section from the navigation to get started.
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
            Use the Train tab to explore workouts or keep your account details
            up to date in Profile.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/train">
                Open Train
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/profile">View Profile</Link>
            </Button>
          </div>
        </section>
      </main>
    </WorkspaceShell>
  );
}
