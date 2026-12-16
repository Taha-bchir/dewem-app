'use client';

import { useState } from 'react';
import { FithubComparison } from '@/components/fithub/fithub-comparison';
import {
  FithubCtaBanner,
  FithubFooter,
} from '@/components/fithub/fithub-cta-footer';
import { FithubFaq } from '@/components/fithub/fithub-faq';
import { FithubFeatures } from '@/components/fithub/fithub-features';
import { FithubHero } from '@/components/fithub/fithub-hero';
import { FithubHowItWorks } from '@/components/fithub/fithub-how-it-works';
import { FithubMarquee } from '@/components/fithub/fithub-marquee';
import { DotGridBackground } from '@/components/fithub/fithub-motion';
import { FithubNavbar } from '@/components/fithub/fithub-navbar';
import { FithubPricing } from '@/components/fithub/fithub-pricing';
import { FithubStories } from '@/components/fithub/fithub-stories';

export type LandingPageProps = {
  sessionNotice?: string | null;
  onRetrySession?: () => void;
};

/**
 * Full Fithub landing page implementation for unauthenticated visitors on `/`.
 * `/login` and `/register` remain wired to the backend API (`apps/api`).
 */
export function LandingPage({
  sessionNotice,
  onRetrySession,
}: LandingPageProps = {}) {
  const [noticeDismissed, setNoticeDismissed] = useState(false);

  return (
    <div className="fithub-root min-h-svh overflow-x-clip">
      <FithubNavbar />

      {sessionNotice && !noticeDismissed ? (
        <div
          role="status"
          className="fixed right-4 bottom-4 z-40 flex max-w-[420px] items-center gap-3 rounded-2xl border border-[var(--fh-border)] bg-[var(--fh-surface)]/95 px-4 py-2.5 text-xs text-[var(--fh-text-secondary)] shadow-lg backdrop-blur-sm"
        >
          <span>{sessionNotice}</span>
          {onRetrySession ? (
            <button
              type="button"
              onClick={onRetrySession}
              className="shrink-0 cursor-pointer font-medium text-[#C35439] hover:underline"
            >
              Retry
            </button>
          ) : null}
          <button
            type="button"
            aria-label="Dismiss notice"
            onClick={() => setNoticeDismissed(true)}
            className="shrink-0 cursor-pointer text-[var(--fh-text-muted)] hover:text-[var(--fh-text)]"
          >
            ✕
          </button>
        </div>
      ) : null}

      <main>
        <DotGridBackground>
          <FithubHero />
          <FithubMarquee />
          <FithubFeatures />
        </DotGridBackground>

        <FithubHowItWorks />

        <DotGridBackground>
          <FithubComparison />
          <FithubStories />
          <FithubPricing />
          <FithubFaq />
          <FithubCtaBanner />
        </DotGridBackground>
      </main>

      <FithubFooter />
    </div>
  );
}
