'use client';

import { useRef } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';

import { FITHUB_EASE, SectionHeader, ThemeImage } from './fithub-motion';

type StepCard = {
  icon: string;
  title: string;
  description: string;
};

const LEFT_CARDS: readonly StepCard[] = [
  {
    icon: '/fithub/hiw-rings.svg',
    title: 'Interactive Body Map',
    description:
      'Tap any muscle to get targeted exercises, form cues, and equipment variations.',
  },
  {
    icon: '/fithub/hiw-workout.svg',
    title: 'AI Fitness Coach',
    description:
      'Chat 24/7 for training advice, recovery tips, and smart plan adjustments.',
  },
];

const RIGHT_CARDS: readonly StepCard[] = [
  {
    icon: '/fithub/hiw-steps.svg',
    title: 'Smart Nutrition',
    description:
      'Pick rated regimes, log daily meals, and stay aligned with calorie and macro goals.',
  },
  {
    icon: '/fithub/hiw-goals.svg',
    title: 'Real Human Coaches',
    description:
      'Train with community coaches or a dedicated private coach tracking you in real time.',
  },
];

function FeatureStepCard({
  card,
  delay,
}: {
  card: StepCard;
  delay: number;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 36 }}
      whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, delay, ease: FITHUB_EASE }}
      whileHover={prefersReduced ? undefined : { y: -4 }}
      className="flex flex-col justify-between gap-[40px] rounded-[20px] border border-transparent bg-[var(--fh-surface)] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.035)] transition-colors duration-300 dark:border-white/10 lg:min-h-[258px] lg:gap-[50px]"
    >
      <div className="flex size-[60px] items-center justify-center rounded-[10px] bg-[var(--fh-surface-muted)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={card.icon}
          alt=""
          width={40}
          height={40}
          className="size-[40px] object-contain"
        />
      </div>

      <div>
        <h3 className="font-clash text-[24px] leading-[36px] font-medium text-[var(--fh-text)]">
          {card.title}
        </h3>
        <p className="font-inter-tight mt-2 text-[16px] leading-[24px] font-normal text-[var(--fh-text-secondary)]">
          {card.description}
        </p>
      </div>
    </motion.div>
  );
}

export function FithubHowItWorks() {
  const prefersReduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 24,
  });
  const phoneParallaxY = useTransform(smoothScroll, [0, 1], [64, -10]);
  const cardsParallaxY = useTransform(smoothScroll, [0, 1], [24, -18]);

  return (
    <section
      ref={sectionRef}
      id="how-it-works"
      className="fithub-warm-gradient relative overflow-hidden px-5 pt-[88px] pb-0 md:px-[30px] md:pt-[120px]"
    >
      <SectionHeader
        pill="How It Works · كيفاش تخدم"
        title="Train With Precision Build Real Results"
        subtitle="Whether you want to build muscle, lose fat, or train smarter — خطوة بخطوة نحو هدفك."
      />

      {/* 3-Column Showcase */}
      <div className="mx-auto mt-12 grid max-w-[1320px] grid-cols-1 items-center gap-6 md:mt-16 lg:grid-cols-[336px_1fr_336px] lg:gap-8">
        {/* Left Cards */}
        <motion.div
          style={prefersReduced ? undefined : { y: cardsParallaxY }}
          className="flex flex-col gap-6 lg:pb-14"
        >
          {LEFT_CARDS.map((card, idx) => (
            <FeatureStepCard
              key={card.title}
              card={card}
              delay={idx * 0.1}
            />
          ))}
        </motion.div>

        {/* Center Phone Mockup */}
        <motion.div
          style={prefersReduced ? undefined : { y: phoneParallaxY }}
          className="order-last mx-auto w-full max-w-[360px] self-end sm:max-w-[420px] lg:order-none lg:max-w-[475px]"
        >
          <ThemeImage
            lightSrc="/fithub/hiw-phone.png"
            darkSrc="/fithub/hiw-phone-dark.png"
            alt="Dewem Activity and Fitness screen showing Daily Activity rings, steps, and distance"
            width={475}
            height={744}
            className="h-auto w-full select-none [mask-image:linear-gradient(to_right,transparent_0%,black_7%,black_93%,transparent_100%)]"
            darkClassName="[mask-image:none]"
          />
        </motion.div>

        {/* Right Cards */}
        <motion.div
          style={prefersReduced ? undefined : { y: cardsParallaxY }}
          className="flex flex-col gap-6 lg:pb-14"
        >
          {RIGHT_CARDS.map((card, idx) => (
            <FeatureStepCard
              key={card.title}
              card={card}
              delay={0.1 + idx * 0.1}
            />
          ))}
        </motion.div>
      </div>
    </section>
  );
}
