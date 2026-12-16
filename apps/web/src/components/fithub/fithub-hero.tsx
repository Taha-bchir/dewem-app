'use client';

import { useRef } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';

import {
  BouncyButton,
  FITHUB_EASE,
  ThemeImage,
  WordReveal,
} from './fithub-motion';

const AVATARS = [
  { src: '/fithub/avatar-1.png', alt: 'Dewem member 1' },
  { src: '/fithub/avatar-2.png', alt: 'Dewem member 2' },
  { src: '/fithub/avatar-3.png', alt: 'Dewem member 3' },
] as const;

export function FithubHero() {
  const prefersReduced = useReducedMotion();
  const showcaseRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: showcaseRef,
    offset: ['start 90%', 'end 15%'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 24,
    mass: 0.4,
  });

  // Distinct parallax depth layers as the user scrolls through the hero device showcase
  const leftCardY = useTransform(smoothProgress, [0, 1], [24, -85]);
  const leftCardX = useTransform(smoothProgress, [0, 1], [0, -22]);

  const rightCardY = useTransform(smoothProgress, [0, 1], [24, -85]);
  const rightCardX = useTransform(smoothProgress, [0, 1], [0, 22]);

  const phoneY = useTransform(smoothProgress, [0, 1], [16, -28]);

  // Workout pills slide outward from behind the phone edges as the middle of the showcase scrolls into view
  const morningRunX = useTransform(smoothProgress, [0.05, 0.45], [110, 0]);
  const morningRunY = useTransform(smoothProgress, [0.05, 1], [12, -18]);
  const morningRunOpacity = useTransform(smoothProgress, [0.05, 0.32], [0, 1]);
  const morningRunScale = useTransform(
    smoothProgress,
    [0.05, 0.45],
    [0.88, 1],
  );

  const yogaSessionX = useTransform(smoothProgress, [0.05, 0.45], [-110, 0]);
  const yogaSessionY = useTransform(smoothProgress, [0.05, 1], [12, -18]);
  const yogaSessionOpacity = useTransform(
    smoothProgress,
    [0.05, 0.32],
    [0, 1],
  );
  const yogaSessionScale = useTransform(
    smoothProgress,
    [0.05, 0.45],
    [0.88, 1],
  );

  return (
    <section
      id="home"
      className="relative overflow-hidden px-5 pt-[130px] pb-[48px] md:px-[30px] md:pt-[186px] md:pb-[60px]"
    >
      {/* Warm peach/cream ambient gradient strip */}
      <div
        aria-hidden="true"
        className="fithub-warm-gradient pointer-events-none absolute inset-x-0 top-[140px] mx-auto h-[551px] max-w-[1980px] opacity-90 [mask-image:linear-gradient(to_bottom,transparent_0%,black_22%,black_75%,transparent_100%)]"
      />

      {/* Centered Hero Copy */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 100 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: FITHUB_EASE }}
        className="relative z-10 mx-auto flex max-w-[860px] flex-col items-center text-center"
      >
        {/* Trust Badge */}
        <div className="inline-flex items-center gap-3 rounded-full border border-transparent bg-white/80 py-1.5 pr-4 pl-2 shadow-[0_2px_12px_rgba(0,0,0,0.03)] backdrop-blur-xs transition-colors duration-300 dark:border-white/10 dark:bg-[#141418]/90">
          <div className="flex items-center">
            {AVATARS.map((avatar, idx) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={avatar.src}
                src={avatar.src}
                alt={avatar.alt}
                width={38}
                height={38}
                className={`size-[38px] rounded-full border-2 border-white object-cover dark:border-[#141418] ${
                  idx > 0 ? '-ml-2.5' : ''
                }`}
              />
            ))}
          </div>
          <span className="font-inter text-[12px] leading-[12px] font-normal text-[var(--fh-text-secondary)]">
            Trusted across Tunisia · داوم على صحّتك
          </span>
        </div>

        {/* Hero H1 */}
        <h1 className="font-clash mt-6 max-w-[840px] text-[36px] leading-[1.18] font-medium text-[var(--fh-text)] md:text-[37px] md:leading-[1.2] xl:text-[62px] xl:leading-[74.4px]">
          <WordReveal
            text="Your Private Fitness & Body Transformation Coach"
            trigger="mount"
            delayOffset={0.12}
            stagger={0.045}
          />
        </h1>

        {/* Subtitle */}
        <p className="font-inter-tight mt-5 max-w-[560px] text-[16px] leading-[24px] font-normal text-[var(--fh-text-secondary)]">
          Dewem is an all-in-one fitness, bodybuilding, and health tracking app
          designed to help you build the body you want with smart guidance, real
          coaches, and complete tracking in one place.
        </p>

        <p className="font-clash mt-3 text-[14px] font-medium tracking-[-0.01em] text-[#C35439]">
          Train with precision. Eat with purpose. Progress with clarity. · يلاّ نبداو
        </p>

        {/* Primary CTA */}
        <div className="mt-7">
          <BouncyButton href="/register" label="Get Started" />
        </div>
      </motion.div>

      {/* Device & Floating Widgets Showcase */}
      <div
        ref={showcaseRef}
        className="relative z-10 mx-auto mt-[56px] flex max-w-[1320px] items-start justify-center gap-4 md:mt-[72px] md:gap-10 lg:gap-16 xl:mt-[80px] xl:gap-[96px]"
      >
        {/* Left Floating Card: Health Score */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, x: -100 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 1, delay: 0.5, ease: FITHUB_EASE }}
          style={
            prefersReduced
              ? undefined
              : { y: leftCardY, x: leftCardX }
          }
          className="mt-6 hidden shrink-0 md:block md:w-[195px] lg:mt-10 lg:w-[260px] xl:mt-12 xl:w-[312px]"
        >
          <ThemeImage
            lightSrc="/fithub/health-score-card.svg"
            darkSrc="/fithub/health-score-card-dark.svg"
            alt="Health Score 78 out of 100 widget"
            width={312}
            height={222}
            className="h-auto w-full rounded-[20px] shadow-[0_24px_60px_rgba(0,0,0,0.06)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.5)] dark:ring-1 dark:ring-white/10"
          />
        </motion.div>

        {/* Center iPhone Mockup + Scroll-Out Workout Pills */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 200 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.2, ease: FITHUB_EASE }}
          style={prefersReduced ? undefined : { y: phoneY }}
          className="relative w-[300px] shrink-0 sm:w-[340px] md:w-[335px] lg:w-[400px] xl:w-[460px]"
        >
          <ThemeImage
            lightSrc="/fithub/hero-phone.png"
            darkSrc="/fithub/hero-phone-dark.png"
            alt="Dewem mobile app dashboard showing daily stats and streak"
            width={475}
            height={719}
            className="relative z-10 h-auto w-full select-none"
          />

          {/* Bottom 118px gradient fade mask into page background */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[118px]"
            style={{
              background:
                'linear-gradient(rgba(var(--fh-bg-rgb), 0) 0%, rgb(var(--fh-bg-rgb)) 100%)',
            }}
          />

          {/* Left overlapping workout pill: Morning Run */}
          <motion.div
            style={
              prefersReduced
                ? undefined
                : {
                    x: morningRunX,
                    y: morningRunY,
                    opacity: morningRunOpacity,
                    scale: morningRunScale,
                  }
            }
            className="absolute top-[63%] -left-[120px] z-20 hidden w-[235px] md:block lg:-left-[165px] lg:w-[295px] xl:-left-[205px] xl:w-[346px]"
          >
            <ThemeImage
              lightSrc="/fithub/morning-run-pill.png"
              darkSrc="/fithub/morning-run-pill-dark.png"
              alt="Morning Run 45 min 320 kcal"
              width={356}
              height={79}
              className="h-auto w-full rounded-[18px] shadow-[0_18px_45px_rgba(0,0,0,0.09)] dark:shadow-[0_18px_45px_rgba(0,0,0,0.55)] dark:ring-1 dark:ring-white/10"
            />
          </motion.div>

          {/* Right overlapping workout pill: Yoga Session */}
          <motion.div
            style={
              prefersReduced
                ? undefined
                : {
                    x: yogaSessionX,
                    y: yogaSessionY,
                    opacity: yogaSessionOpacity,
                    scale: yogaSessionScale,
                  }
            }
            className="absolute top-[52%] -right-[120px] z-20 hidden w-[235px] md:block lg:-right-[165px] lg:w-[295px] xl:-right-[205px] xl:w-[346px]"
          >
            <ThemeImage
              lightSrc="/fithub/yoga-session-pill.png"
              darkSrc="/fithub/yoga-session-pill-dark.png"
              alt="Yoga Session 30 min 80 kcal"
              width={356}
              height={79}
              className="h-auto w-full rounded-[18px] shadow-[0_18px_45px_rgba(0,0,0,0.09)] dark:shadow-[0_18px_45px_rgba(0,0,0,0.55)] dark:ring-1 dark:ring-white/10"
            />
          </motion.div>
        </motion.div>

        {/* Right Floating Card: Weekly Sleep */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, x: 100 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 1, delay: 0.5, ease: FITHUB_EASE }}
          style={
            prefersReduced
              ? undefined
              : { y: rightCardY, x: rightCardX }
          }
          className="relative mt-6 hidden shrink-0 md:block md:w-[195px] lg:mt-10 lg:w-[260px] xl:mt-12 xl:w-[312px]"
        >
          <ThemeImage
            lightSrc="/fithub/weekly-sleep-card.png"
            darkSrc="/fithub/weekly-sleep-card-dark.png"
            alt="Weekly Sleep chart averaging 7h 18m"
            width={312}
            height={235}
            className="h-auto w-full rounded-[20px] shadow-[0_24px_60px_rgba(0,0,0,0.06)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.5)] dark:ring-1 dark:ring-white/10"
          />

          {/* Full-card proportional SVG spline aligned directly to the Mon–Sun bars */}
          <svg
            viewBox="0 0 312 235"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <motion.path
              d="M42 122 C60 120, 72 132, 83 132 C98 132, 110 118, 124 118 C138 118, 150 134, 165 134 C180 134, 192 122, 206 116 C220 110, 234 98, 247 98 C262 98, 274 112, 288 112"
              stroke="#C35439"
              strokeWidth="2.5"
              strokeLinecap="round"
              initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.4, delay: 0.85, ease: FITHUB_EASE }}
            />
          </svg>

          {/* 2.5 Hrs badge aligned so its bottom-right dot sits dead-center on Sat (247, 98) */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 1.45, ease: FITHUB_EASE }}
            className="pointer-events-none absolute top-[30.8%] left-[65.9%] w-[15.5%]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/fithub/weekly-sleep-badge.svg"
              alt=""
              width={34}
              height={23}
              className="h-auto w-full"
            />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
