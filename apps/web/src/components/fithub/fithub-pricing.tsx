'use client';

import { motion, useReducedMotion } from 'framer-motion';

import { FITHUB_EASE, RollButton, SectionHeader } from './fithub-motion';

type PlanFeature = {
  label: string;
  included: boolean;
};

type PricingPlan = {
  id: string;
  badge: string;
  description: string;
  price: string;
  period: string;
  popular: boolean;
  ctaLabel: string;
  features: readonly PlanFeature[];
};

const PLANS: readonly PricingPlan[] = [
  {
    id: 'free',
    badge: 'Free · مجّاني',
    description:
      'Start with the interactive body map, basic tracking, regimes, and limited AI coach.',
    price: '0 DT',
    period: '/month',
    popular: false,
    ctaLabel: 'Start Free',
    features: [
      { label: 'Interactive body map & form cues', included: true },
      { label: 'AI fitness coach (limited)', included: true },
      { label: 'Basic workout tracking & regimes', included: true },
      { label: 'Verified community coaches', included: false },
      { label: 'Dedicated private human coach', included: false },
    ],
  },
  {
    id: 'plus',
    badge: 'Plus · الأكثر طلباً',
    description:
      'Unlock unlimited AI coaching, full smart nutrition, and verified community coaches.',
    price: '29 DT',
    period: '/month',
    popular: true,
    ctaLabel: 'Get Plus',
    features: [
      { label: 'Interactive body map & all variations', included: true },
      { label: 'Unlimited 24/7 AI fitness coach', included: true },
      { label: 'Full regimes & macro tracking', included: true },
      { label: 'Verified community human coaches', included: true },
      { label: 'Dedicated private human coach', included: false },
    ],
  },
  {
    id: 'ultimate',
    badge: 'Ultimate · مع مدرّبك الخاص',
    description:
      'Everything in Plus plus your own dedicated private coach tracking you in real time.',
    price: '89 DT',
    period: '/month',
    popular: false,
    ctaLabel: 'Go Ultimate',
    features: [
      { label: 'Everything in Plus included', included: true },
      { label: 'Dedicated private human coach', included: true },
      { label: 'Real-time progress & form reviews', included: true },
      { label: 'Custom training & meal adjustments', included: true },
      { label: 'Direct 1-on-1 accountability check-ins', included: true },
    ],
  },
];

function PlanCheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="size-6 shrink-0 text-[#C35439]"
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

function PlanCrossIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="size-6 shrink-0 text-[#5E5F5C]"
    >
      <path
        d="M17 7L7 17M7 7L17 17"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FithubPricing() {
  const prefersReduced = useReducedMotion();

  return (
    <section
      id="pricing"
      className="px-5 py-[48px] md:px-[30px] md:py-[60px]"
    >
      <SectionHeader
        pill="Simple Plans · خطط بسيطة"
        title="Simple Plans for Every Fitness Goal"
        subtitle="Start free, unlock community coaching with Plus, or get your own private coach with Ultimate."
      />

      <div className="mx-auto mt-[48px] grid max-w-[1320px] grid-cols-1 gap-6 md:mt-[56px] lg:grid-cols-3">
        {PLANS.map((plan, idx) => (
          <motion.div
            key={plan.id}
            initial={prefersReduced ? false : { opacity: 0, y: 40 }}
            whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              duration: 0.75,
              delay: idx * 0.1,
              ease: FITHUB_EASE,
            }}
            className="flex flex-col justify-between rounded-[30px] border border-transparent bg-[var(--fh-surface)] p-6 shadow-[0_6px_30px_rgba(0,0,0,0.025)] transition-colors duration-300 dark:border-white/10 sm:p-7"
          >
            <div>
              {/* Inner header box */}
              <div
                className="flex min-h-[235px] flex-col justify-between gap-6 rounded-[20px] border border-transparent p-6 dark:border-white/8"
                style={{
                  background: plan.popular
                    ? 'var(--fh-popular-gradient)'
                    : 'var(--fh-essential-gradient)',
                }}
              >
                <div className="space-y-4">
                  <span
                    className={
                      plan.popular
                        ? 'font-inter inline-block rounded-full bg-[#C35439] px-4 py-2 text-[12px] leading-[12px] font-normal text-white'
                        : 'font-urbanist inline-block rounded-full bg-[var(--fh-surface)] px-4 py-2 text-[12px] leading-[14.4px] font-normal text-[var(--fh-text)]'
                    }
                  >
                    {plan.badge}
                  </span>

                  <p className="font-inter-tight text-[15px] leading-[23px] font-normal text-[var(--fh-text-secondary)]">
                    {plan.description}
                  </p>
                </div>

                <div className="flex items-baseline gap-1.5">
                  <span className="font-clash text-[38px] leading-[1.1] font-medium tracking-[-0.03em] text-[var(--fh-text)] xl:text-[46px]">
                    {plan.price}
                  </span>
                  <span className="font-clash text-[17px] leading-[28px] font-medium tracking-[-0.02em] text-[var(--fh-text-muted)]">
                    {plan.period}
                  </span>
                </div>
              </div>

              {/* Feature list */}
              <ul className="my-7 flex flex-col gap-4 px-1">
                {plan.features.map((feat) => (
                  <li key={feat.label} className="flex items-center gap-3">
                    {feat.included ? <PlanCheckIcon /> : <PlanCrossIcon />}
                    <span
                      className={`font-clash text-[17px] leading-[26px] font-medium tracking-[-0.02em] ${
                        feat.included
                          ? 'text-[var(--fh-text)]'
                          : 'text-[var(--fh-text-muted)]'
                      }`}
                    >
                      {feat.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <RollButton
              href="/register"
              label={plan.ctaLabel}
              variant={plan.popular || plan.id === 'ultimate' ? 'accent' : 'muted'}
            />
          </motion.div>
        ))}
      </div>
    </section>
  );
}
