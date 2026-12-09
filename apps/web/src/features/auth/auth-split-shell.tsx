'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

import { DawemLogo } from '@/components/dawem-logo';
import { ThemeToggle } from '@/components/theme-toggle';
import { markOnboardingCompleted } from './onboarding-storage';

export type AuthSplitShellProps = {
  title: string;
  description: string;
  showcaseImage?: string;
  showcaseImageAlt?: string;
  children: React.ReactNode;
};

export function AuthSplitShell({
  title,
  description,
  showcaseImage = '/images/onboarding-coaching.jpg',
  showcaseImageAlt = 'A Dewem coach guiding an athlete during training.',
  children,
}: AuthSplitShellProps) {
  return (
    <div className="bg-background text-foreground flex min-h-svh flex-col">
      <div className="flex flex-1">
        {/* Left Side — Clean Centered Form */}
        <div className="bg-background relative flex flex-1 flex-col p-5 sm:p-8 lg:p-10 xl:p-12">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/"
              onClick={markOnboardingCompleted}
              aria-label="Go to DAWEM home"
              className="focus-visible:outline-ring rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 xl:hidden"
            >
              <DawemLogo className="h-9 w-auto" />
            </Link>

            <Link
              href="/"
              onClick={markOnboardingCompleted}
              className="text-muted-foreground hover:text-foreground hover:bg-muted/70 hidden h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors xl:inline-flex"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>Home</span>
            </Link>

            <ThemeToggle />
          </div>

          <div className="flex flex-1 items-center justify-center py-8">
            <div className="w-full max-w-[400px] space-y-6">
              <div className="space-y-2 text-center">
                <h1 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                  {title}
                </h1>
                <p className="text-muted-foreground text-sm leading-6">
                  {description}
                </p>
              </div>

              {children}
            </div>
          </div>
        </div>

        {/* Right Side — Minimal Full-Bleed Visual + Centered Mark */}
        <aside
          className="bg-dewem-ink relative hidden flex-1 items-center justify-center overflow-hidden p-12 xl:flex"
          aria-label="Dewem brand showcase"
        >
          <Image
            src={showcaseImage}
            alt={showcaseImageAlt}
            fill
            priority
            sizes="50vw"
            className="object-cover"
          />
          <div
            aria-hidden="true"
            className="bg-dewem-ink/80 absolute inset-0"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.22),transparent_58%)]"
          />
          <Link
            href="/"
            onClick={markOnboardingCompleted}
            aria-label="Go to DAWEM home"
            className="focus-visible:outline-ring relative z-10 rounded-3xl transition-transform duration-300 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-8"
          >
            <DawemLogo
              tone="light"
              className="h-28 w-auto drop-shadow-[0_12px_36px_rgba(23,130,253,0.28)]"
            />
          </Link>
        </aside>
      </div>
    </div>
  );
}
