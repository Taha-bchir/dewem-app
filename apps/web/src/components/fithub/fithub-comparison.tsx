'use client';

import { motion, useReducedMotion } from 'framer-motion';

import { FITHUB_EASE, SectionHeader } from './fithub-motion';

const WITHOUT_ITEMS = [
  'Random gym routines with no clear progression',
  'Unsure about form or which exercises hit each muscle',
  'Rigid meal plans that ignore everyday Tunisian food',
  'No real coach or accountability when motivation drops',
  'Guesswork instead of tracked strength & body gains',
] as const;

const WITH_ITEMS = [
  'Interactive body map matched to your level & equipment',
  '24/7 AI fitness coach for training, nutrition & recovery',
  'Rated food regimes & effortless calorie and macro tracking',
  'Verified community coaches & private real-time coaching',
  'Workout logs, measurements, progress photos & clear charts',
] as const;

function CrossIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="size-6 shrink-0 text-[#C35439]"
    >
      <path
        d="M17 7L7 17M7 7L17 17"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="size-6 shrink-0 text-[#2FAD61]"
    >
      <path
        d="M5 13L9.5 17.5L19 7"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FithubComparison() {
  const prefersReduced = useReducedMotion();

  return (
    <section
      id="comparison"
      className="px-5 pt-[80px] pb-[48px] md:px-[30px] md:pt-[120px] md:pb-[60px]"
    >
      <SectionHeader
        pill="Comparison · الفرق"
        title="Upgrade Your Fitness Experience"
        subtitle="Discover a smarter, simpler way to train, eat, and transform your body with confidence."
      />

      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 40 }}
        whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.75, ease: FITHUB_EASE }}
        className="mx-auto mt-[48px] grid max-w-[1320px] grid-cols-1 items-center gap-6 rounded-[30px] border border-transparent bg-[var(--fh-surface)] p-5 shadow-[0_6px_30px_rgba(0,0,0,0.025)] transition-colors duration-300 dark:border-white/10 sm:p-8 md:mt-[56px] lg:grid-cols-[minmax(0,580fr)_minmax(0,644fr)] lg:gap-8"
      >
        {/* Left: Without Dewem */}
        <div className="p-3 sm:p-5 lg:p-6">
          <h3 className="font-clash text-[28px] leading-[36px] font-medium text-[var(--fh-text)] sm:text-[32px] sm:leading-[38.4px]">
            Without Dewem
          </h3>

          <ul className="mt-7 flex flex-col gap-5">
            {WITHOUT_ITEMS.map((item, idx) => (
              <motion.li
                key={item}
                initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{
                  duration: 0.5,
                  delay: idx * 0.07,
                  ease: FITHUB_EASE,
                }}
                className="flex items-center gap-3.5"
              >
                <CrossIcon />
                <span className="font-clash text-[18px] leading-[28px] font-medium tracking-[-0.54px] text-[var(--fh-text-muted)] sm:text-[20px] sm:leading-[30px] sm:tracking-[-0.6px]">
                  {item}
                </span>
              </motion.li>
            ))}
          </ul>
        </div>

        {/* Right: With Dewem */}
        <div className="rounded-[30px] border border-transparent bg-[var(--fh-bg)] p-6 transition-colors duration-300 dark:border-white/10 sm:p-8">
          <h3 className="font-clash text-[28px] leading-[36px] font-medium text-[var(--fh-text)] sm:text-[32px] sm:leading-[38.4px]">
            With Dewem
          </h3>

          <ul className="mt-7 flex flex-col gap-5">
            {WITH_ITEMS.map((item, idx) => (
              <motion.li
                key={item}
                initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{
                  duration: 0.5,
                  delay: idx * 0.07,
                  ease: FITHUB_EASE,
                }}
                className="flex items-center gap-3.5"
              >
                <CheckIcon />
                <span className="font-clash text-[18px] leading-[28px] font-medium tracking-[-0.54px] text-[var(--fh-text)] sm:text-[20px] sm:leading-[30px] sm:tracking-[-0.6px]">
                  {item}
                </span>
              </motion.li>
            ))}
          </ul>
        </div>
      </motion.div>
    </section>
  );
}
