'use client';

import { motion, useReducedMotion } from 'framer-motion';

import { FITHUB_EASE, SectionHeader } from './fithub-motion';

const STORIES = [
  {
    image: '/fithub/story-1.png',
    title: 'Sarra · Tunis',
    quote:
      '“The interactive body map fixed my form from day one. بديت من الصفر و توا نتدرّب بكلّ ثقة.”',
  },
  {
    image: '/fithub/story-2.png',
    title: 'Mehdi · Sousse',
    quote:
      '“With my private coach on Ultimate, I hit every PR and stayed consistent. داوم على خدمتك ديما!”',
  },
  {
    image: '/fithub/story-3.png',
    title: 'Yasmine · Sfax',
    quote:
      '“The AI coach adapts my macros around Tunisian home meals with zero stress. نظام ساهل و واضح.”',
  },
] as const;

export function FithubStories() {
  const prefersReduced = useReducedMotion();

  return (
    <section
      id="stories"
      className="px-5 py-[48px] md:px-[30px] md:py-[60px]"
    >
      <SectionHeader
        pill="Stories · قصص نجاح من تونس"
        title="Real Progress Across Tunisia"
        subtitle="From Tunis to Sousse and Sfax — real people building strength and consistency with Dewem."
      />

      <div className="mx-auto mt-[48px] grid max-w-[1320px] grid-cols-1 gap-6 md:mt-[56px] md:grid-cols-3">
        {STORIES.map((story, idx) => (
          <motion.article
            key={story.title}
            initial={prefersReduced ? false : { opacity: 0, y: 44 }}
            whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              duration: 0.75,
              delay: idx * 0.1,
              ease: FITHUB_EASE,
            }}
            className="group relative h-[480px] overflow-hidden rounded-[30px] border border-transparent bg-[var(--fh-surface-alt)] transition-colors duration-300 dark:border-white/10 sm:h-[520px] xl:h-[557px]"
          >
            {/* Studio portrait */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={story.image}
              alt={story.title}
              width={424}
              height={557}
              className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />

            {/* Bottom warm ambient overlay */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[180px] dark:hidden"
              style={{
                background:
                  'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(251, 235, 217, 0.72) 58%, rgba(253, 223, 210, 0.88) 100%)',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-[180px] dark:block"
              style={{
                background:
                  'linear-gradient(180deg, rgba(20,20,24,0) 0%, rgba(20,20,24,0.72) 60%, rgba(20,20,24,0.92) 100%)',
              }}
            />

            {/* Inset terracotta card */}
            <div className="absolute inset-x-4 bottom-4 rounded-[20px] bg-[#C35439] p-6 shadow-[0_12px_30px_rgba(195,84,57,0.28)]">
              <h3 className="font-clash text-[22px] leading-[32px] font-medium text-white xl:text-[24px] xl:leading-[36px]">
                {story.title}
              </h3>
              <p className="font-inter-tight mt-1.5 text-[15px] leading-[22px] font-normal text-[#ECECEC] xl:text-[16px] xl:leading-[24px]">
                {story.quote}
              </p>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
