'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';

import {
  DewemBrandLogo,
  DotGridBackground,
  FITHUB_EASE,
  ThemeImage,
} from '@/components/fithub/fithub-motion';
import { FithubThemeToggle } from '@/components/fithub/fithub-theme-toggle';

export type AuthSplitShellProps = {
  title: string;
  description: string;
  badge?: string;
  children: React.ReactNode;
};

const AVATARS = [
  { src: '/fithub/avatar-1.png', alt: 'Dewem member' },
  { src: '/fithub/avatar-2.png', alt: 'Dewem member' },
  { src: '/fithub/avatar-3.png', alt: 'Dewem member' },
] as const;

export function AuthSplitShell({
  title,
  description,
  badge = 'DAWEM · داوم',
  children,
}: AuthSplitShellProps) {
  const prefersReduced = useReducedMotion();

  return (
    <div className="fithub-root relative flex min-h-svh flex-col overflow-x-clip">
      <div className="grid flex-1 xl:grid-cols-2">
        {/* Left Side — Dot-Grid Backdrop + Dewem Auth Card */}
        <DotGridBackground className="flex flex-col">
          <div
            aria-hidden="true"
            className="fithub-warm-gradient pointer-events-none absolute inset-x-0 top-0 h-[340px] opacity-75 [mask-image:linear-gradient(to_bottom,black_15%,transparent_100%)]"
          />

          <div className="relative z-10 flex flex-1 flex-col p-5 sm:p-8 lg:p-10">
            {/* Top Bar */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Link
                  href="/"
                  aria-label="Go to Dewem home"
                  className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C35439]"
                >
                  <DewemBrandLogo />
                </Link>

                <Link
                  href="/"
                  className="font-clash hidden h-[40px] items-center gap-1.5 rounded-full border border-[var(--fh-border)] bg-[var(--fh-surface)] px-4 text-[14px] font-medium text-[var(--fh-text-muted)] shadow-[0_2px_10px_rgba(0,0,0,0.03)] transition-colors hover:text-[var(--fh-text)] sm:inline-flex"
                >
                  <ArrowLeft className="size-3.5" aria-hidden="true" />
                  <span>Home</span>
                </Link>
              </div>

              <FithubThemeToggle />
            </div>

            {/* Centered Rounded Card */}
            <div className="flex flex-1 items-center justify-center py-8">
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: FITHUB_EASE }}
                className="w-full max-w-[440px] rounded-[30px] border border-transparent bg-[var(--fh-surface)] p-7 shadow-[0_12px_40px_rgba(0,0,0,0.045)] transition-colors duration-300 dark:border-white/10 dark:shadow-[0_20px_60px_rgba(0,0,0,0.45)] sm:p-9"
              >
                <div className="mb-6 space-y-2.5 text-center">
                  <span className="font-inter-tight inline-flex items-center justify-center rounded-full bg-[var(--fh-surface-muted)] px-3.5 py-1 text-[12px] font-medium text-[#C35439]">
                    {badge}
                  </span>
                  <h1 className="font-clash text-[28px] leading-[1.18] font-medium tracking-[-0.02em] text-[var(--fh-text)] sm:text-[32px]">
                    {title}
                  </h1>
                  <p className="font-inter-tight text-[15px] leading-[22px] text-[var(--fh-text-secondary)]">
                    {description}
                  </p>
                </div>

                {children}
              </motion.div>
            </div>
          </div>
        </DotGridBackground>

        {/* Right Side — Terracotta Dewem Brand Showcase */}
        <aside
          className="relative hidden p-6 xl:flex"
          aria-label="Dewem brand showcase"
        >
          <div className="relative flex w-full flex-col justify-between overflow-hidden rounded-[30px] bg-[#C35439] px-10 pt-10 pb-0 shadow-[0_20px_60px_rgba(195,84,57,0.22)]">
            <div className="relative z-10 space-y-5">
              <div className="inline-flex items-center gap-3 rounded-full bg-white/15 py-1.5 pr-4 pl-2 backdrop-blur-xs">
                <div className="flex items-center">
                  {AVATARS.map((avatar, idx) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={avatar.src}
                      src={avatar.src}
                      alt={avatar.alt}
                      width={30}
                      height={30}
                      className={`size-[30px] rounded-full border-2 border-[#C35439] object-cover ${
                        idx > 0 ? '-ml-2' : ''
                      }`}
                    />
                  ))}
                </div>
                <span className="font-inter-tight text-[12px] font-medium text-white">
                  Trusted across Tunisia · داوم على صحّتك
                </span>
              </div>

              <h2 className="font-clash max-w-[460px] text-[42px] leading-[1.15] font-medium text-white">
                Train with precision. Eat with purpose.
              </h2>

              <p className="font-inter-tight max-w-[440px] text-[16px] leading-[24px] text-[#FCEBE5]">
                Interactive body map, 24/7 AI fitness coach, smart nutrition
                regimes, and real human coaches in one clean workspace.
              </p>
            </div>

            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.15, ease: FITHUB_EASE }}
              className="relative z-10 mx-auto mt-8 w-full max-w-[390px] self-end"
            >
              <ThemeImage
                lightSrc="/fithub/cta-phone.png"
                darkSrc="/fithub/cta-phone-dark.png"
                alt="Dewem Goals and Challenges app preview"
                width={437}
                height={512}
                className="h-auto w-full select-none"
              />
            </motion.div>
          </div>
        </aside>
      </div>
    </div>
  );
}
