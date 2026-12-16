'use client';

import { useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';

import { FITHUB_EASE, SectionHeader, ThemeImage } from './fithub-motion';

const MUSCLE_PRESETS = [
  {
    id: 'chest',
    label: 'Chest',
    ar: 'الصدر',
    exercise: 'Incline Dumbbell Press',
    cue: '30° bench · 3s controlled lower · Full stretch',
  },
  {
    id: 'back',
    label: 'Back',
    ar: 'الظهر',
    exercise: 'Chest-Supported Row',
    cue: 'Pull elbows to hips · Pause 1s at peak contraction',
  },
  {
    id: 'legs',
    label: 'Legs',
    ar: 'الساقين',
    exercise: 'Barbell Back Squat',
    cue: 'Brace core · Knees track toes · Full depth',
  },
  {
    id: 'shoulders',
    label: 'Shoulders',
    ar: 'الأكتاف',
    exercise: 'Cable Lateral Raise',
    cue: 'Lead with elbows · Slight forward torso lean',
  },
  {
    id: 'core',
    label: 'Core',
    ar: 'البطن',
    exercise: 'Hanging Leg Raise',
    cue: 'Posterior pelvic tilt · Zero momentum swing',
  },
] as const;

const TOTAL_TICKS = 26;
const TARGET_PERCENT = 54;

function BodyMapCard() {
  const prefersReduced = useReducedMotion();
  const [selectedId, setSelectedId] = useState<string>(MUSCLE_PRESETS[0].id);
  const active =
    MUSCLE_PRESETS.find((m) => m.id === selectedId) ?? MUSCLE_PRESETS[0];

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 40 }}
      whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.75, ease: FITHUB_EASE }}
      className="flex min-h-[290px] flex-col justify-between gap-6 rounded-[30px] border border-transparent bg-[var(--fh-surface)] p-7 shadow-[0_6px_30px_rgba(0,0,0,0.025)] transition-colors duration-300 dark:border-white/10 sm:p-8 xl:min-h-[319px]"
    >
      <div className="space-y-4">
        <div
          role="tablist"
          aria-label="Select muscle group"
          className="flex flex-wrap gap-2"
        >
          {MUSCLE_PRESETS.map((muscle) => {
            const isSelected = muscle.id === active.id;
            return (
              <button
                key={muscle.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedId(muscle.id)}
                className={`font-clash cursor-pointer rounded-full px-4 py-2 text-[14px] font-medium transition-all duration-200 ${
                  isSelected
                    ? 'bg-[#C35439] text-white shadow-[0_6px_18px_rgba(195,84,57,0.28)]'
                    : 'bg-[var(--fh-surface-muted)] text-[var(--fh-text-secondary)] hover:text-[var(--fh-text)]'
                }`}
              >
                {muscle.label}{' '}
                <span className="opacity-75">· {muscle.ar}</span>
              </button>
            );
          })}
        </div>

        <motion.div
          key={active.id}
          initial={prefersReduced ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: FITHUB_EASE }}
          className="flex items-center justify-between gap-4 rounded-[18px] bg-[var(--fh-surface-alt)] px-5 py-4 transition-colors duration-300"
        >
          <div>
            <p className="font-urbanist text-[12px] font-normal text-[#C35439]">
              Recommended for {active.label}
            </p>
            <p className="font-clash mt-0.5 text-[20px] font-medium text-[var(--fh-text)]">
              {active.exercise}
            </p>
            <p className="font-inter-tight mt-0.5 text-[13px] text-[var(--fh-text-secondary)]">
              {active.cue}
            </p>
          </div>
          <span className="font-clash hidden shrink-0 rounded-full bg-[#C35439]/12 px-3 py-1 text-[12px] font-medium text-[#C35439] sm:inline-block">
            Form Guide
          </span>
        </motion.div>
      </div>

      <div>
        <h3 className="font-clash text-[26px] leading-[1.2] font-medium text-[var(--fh-text)] sm:text-[32px] sm:leading-[38.4px]">
          Interactive Body Map
        </h3>
        <p className="font-inter-tight mt-2.5 text-[16px] leading-[24px] font-normal text-[var(--fh-text-secondary)]">
          Tap any muscle on a clear body anatomy interface and instantly get the
          best exercises, proper form guidance, and equipment variations.
        </p>
      </div>
    </motion.div>
  );
}

function GoalProgressCard() {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.35 });
  const [percent, setPercent] = useState(prefersReduced ? TARGET_PERCENT : 0);

  useEffect(() => {
    if (!inView || prefersReduced) return;
    const controls = animate(0, TARGET_PERCENT, {
      duration: 1.35,
      ease: FITHUB_EASE,
      onUpdate: (latest) => setPercent(Math.round(latest)),
    });
    return () => controls.stop();
  }, [inView, prefersReduced]);

  const activeTicks = Math.round((percent / 100) * TOTAL_TICKS);

  return (
    <motion.div
      ref={ref}
      initial={prefersReduced ? false : { opacity: 0, y: 40 }}
      whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.75, delay: 0.1, ease: FITHUB_EASE }}
      className="flex min-h-[480px] flex-col justify-between gap-6 rounded-[30px] border border-transparent bg-[var(--fh-surface)] p-7 shadow-[0_6px_30px_rgba(0,0,0,0.025)] transition-colors duration-300 dark:border-white/10 sm:p-8 xl:min-h-[519px]"
    >
      <div className="space-y-4">
        {/* Lose 10 pounds inner widget */}
        <div className="overflow-hidden rounded-[20px] bg-[#F7F7F7] dark:bg-[#141418] dark:ring-1 dark:ring-white/10">
          <ThemeImage
            lightSrc="/fithub/goal-widget.png"
            darkSrc="/fithub/goal-widget-dark.png"
            alt="Goal widget showing Lose 10 pounds from 175 lbs to 160 lbs"
            width={570}
            height={298}
            className="h-auto w-full object-cover"
          />
        </div>

        {/* Live Animated Segmented Progress Bar */}
        <div className="rounded-[18px] bg-[var(--fh-surface-alt)] px-5 py-4 transition-colors duration-300">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-urbanist text-[12px] leading-[14.4px] font-normal text-[var(--fh-text-secondary)]">
              Progress
            </span>
            <span className="font-urbanist text-[16px] leading-[19.2px] font-semibold text-[var(--fh-text)] tabular-nums">
              {percent}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Goal progress"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="flex items-center justify-between gap-[5px] sm:gap-[7px]"
          >
            {Array.from({ length: TOTAL_TICKS }).map((_, idx) => {
              const filled = idx < activeTicks;
              return (
                <span
                  key={idx}
                  className={`h-[26px] flex-1 rounded-full transition-colors duration-200 ${
                    filled ? 'bg-[#C35439]' : 'bg-[var(--fh-surface-muted)]'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div>
        <h3 className="font-clash text-[26px] leading-[1.2] font-medium text-[var(--fh-text)] sm:text-[32px] sm:leading-[38.4px]">
          Complete Progress Tracking
        </h3>
        <p className="font-inter-tight mt-2.5 text-[16px] leading-[24px] font-normal text-[var(--fh-text-secondary)]">
          Log workouts, track measurements, upload progress photos, monitor
          strength gains, and see clear charts of your transformation over time.
        </p>
      </div>
    </motion.div>
  );
}

export function FithubFeatures() {
  const prefersReduced = useReducedMotion();
  const sleepCardRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress: sleepScroll } = useScroll({
    target: sleepCardRef,
    offset: ['start end', 'end start'],
  });
  const smoothSleepScroll = useSpring(sleepScroll, {
    stiffness: 120,
    damping: 24,
  });
  const sleepPhoneY = useTransform(smoothSleepScroll, [0, 1], [52, -16]);

  return (
    <section
      id="features"
      className="px-5 pt-[48px] pb-[80px] md:px-[30px] md:pt-[60px] md:pb-[120px]"
    >
      <SectionHeader
        pill="Features · شنوّة يقدّملك داوم"
        title="Everything You Need to Build Better"
        subtitle="Smart guidance, real coaches, and complete tracking in one place — من غير تعقيد."
      />

      {/* 2-Column Bento Grid */}
      <div className="mx-auto mt-[48px] grid max-w-[1320px] grid-cols-1 gap-6 lg:mt-[56px] lg:grid-cols-[minmax(0,634fr)_minmax(0,662fr)]">
        {/* Left Column */}
        <div className="flex flex-col gap-6">
          {/* Card 1: Interactive Body Map */}
          <BodyMapCard />

          {/* Card 2: Complete Progress Tracking */}
          <GoalProgressCard />
        </div>

        {/* Right Tall Card: AI Fitness Coach */}
        <motion.div
          ref={sleepCardRef}
          initial={prefersReduced ? false : { opacity: 0, y: 40 }}
          whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.8, delay: 0.15, ease: FITHUB_EASE }}
          className="flex flex-col justify-between overflow-hidden rounded-[30px] border border-transparent bg-[var(--fh-surface-alt)] px-7 pt-7 pb-0 shadow-[0_6px_30px_rgba(0,0,0,0.025)] transition-colors duration-300 dark:border-white/10 sm:px-8 sm:pt-8 lg:h-[862px]"
        >
          <div>
            <h3 className="font-clash text-[26px] leading-[1.2] font-medium text-[var(--fh-text)] sm:text-[32px] sm:leading-[38.4px]">
              AI Fitness Coach · معاك ديما
            </h3>
            <p className="font-inter-tight mt-2.5 max-w-[490px] text-[16px] leading-[24px] font-normal text-[var(--fh-text-secondary)]">
              Chat anytime with an AI specialized in training, bodybuilding,
              nutrition, and recovery. It understands your goals, experience,
              and progress to give personalized advice and workout adjustments.
            </p>
          </div>

          <motion.div
            style={prefersReduced ? undefined : { y: sleepPhoneY }}
            className="mx-auto mt-8 w-full max-w-[431px] self-end"
          >
            <ThemeImage
              lightSrc="/fithub/sleep-phone.jpg"
              darkSrc="/fithub/sleep-phone-dark.jpg"
              alt="Dewem AI recovery and sleep tracking interface"
              width={431}
              height={645}
              className="h-auto w-full rounded-t-[36px] object-cover shadow-[0_-12px_40px_rgba(0,0,0,0.06)] dark:shadow-[0_-12px_40px_rgba(0,0,0,0.45)] dark:ring-1 dark:ring-white/10"
            />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
