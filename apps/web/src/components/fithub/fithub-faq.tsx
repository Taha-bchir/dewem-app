'use client';

import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

import { FITHUB_EASE, SectionHeader } from './fithub-motion';

const FAQ_ITEMS = [
  {
    id: 'body-map',
    question: 'How does the Interactive Body Map work?',
    answer:
      'Tap any muscle on the anatomy interface to instantly get the best exercises for that muscle, complete with proper form guidance and variations tailored to your level and available gym or home equipment.',
  },
  {
    id: 'plus-vs-ultimate',
    question: 'What is the difference between Plus and Ultimate?',
    answer:
      'Plus gives you full AI coaching and access to verified community coaches who support you. Ultimate gives you everything plus a dedicated private human coach who tracks your progress in real time, reviews your form, and adjusts your plan.',
  },
  {
    id: 'tunisian-meals',
    question: 'Does Smart Nutrition work with Tunisian meals?',
    answer:
      'Yes! You can choose from ready-made food regimes or community-created plans rated by real users, and log everyday Tunisian meals easily to stay aligned with your calorie and macro targets.',
  },
  {
    id: 'equipment',
    question: 'Do I need a gym membership to use Dewem?',
    answer:
      'Not at all. Whether you train at a gym or at home with bodyweight or dumbbells, Dewem adapts exercise variations and workout plans to the equipment you have.',
  },
  {
    id: 'start-free',
    question: 'Can I start on the Free plan and upgrade later?',
    answer:
      'Yes! You can create an account for free to use the body map, basic tracking, food regimes, and limited AI coach, and upgrade to Plus or Ultimate whenever you want.',
  },
] as const;

export function FithubFaq() {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);
  const prefersReduced = useReducedMotion();

  const handleToggle = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="faq"
      className="px-5 pt-[48px] pb-[80px] md:px-[30px] md:pt-[60px] md:pb-[120px]"
    >
      <SectionHeader
        pill="FAQ · أسئلة متداولة"
        title="Answers to Common Questions"
        subtitle="Everything you need to know about Dewem, coaching, and nutrition before getting started."
      />

      <div className="mx-auto mt-[48px] flex max-w-[1000px] flex-col gap-4 md:mt-[56px]">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openId === item.id;
          const panelId = `faq-panel-${item.id}`;
          const buttonId = `faq-trigger-${item.id}`;

          return (
            <motion.div
              key={item.id}
              initial={prefersReduced ? false : { opacity: 0, y: 28 }}
              whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{
                duration: 0.65,
                delay: idx * 0.06,
                ease: FITHUB_EASE,
              }}
              className="rounded-[24px] border border-transparent bg-[var(--fh-surface)] px-6 py-5 shadow-[0_4px_24px_rgba(0,0,0,0.02)] transition-colors duration-300 dark:border-white/10 sm:rounded-[30px] sm:px-8 sm:py-7"
            >
              <h3>
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => handleToggle(item.id)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C35439]"
                >
                  <span className="font-clash text-[20px] leading-[1.25] font-medium text-[var(--fh-text)] sm:text-[26px] xl:text-[32px] xl:leading-[38.4px]">
                    {item.question}
                  </span>

                  <motion.span
                    aria-hidden="true"
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.28, ease: FITHUB_EASE }}
                    className="flex size-8 shrink-0 items-center justify-center text-[var(--fh-text)]"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      className="size-6"
                    >
                      <path
                        d="M6 9L12 15L18 9"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </motion.span>
                </button>
              </h3>

              <AnimatePresence initial={false}>
                {isOpen ? (
                  <motion.div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    initial={
                      prefersReduced
                        ? false
                        : { height: 0, opacity: 0 }
                    }
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={
                      prefersReduced
                        ? undefined
                        : { height: 0, opacity: 0 }
                    }
                    transition={{ duration: 0.32, ease: FITHUB_EASE }}
                    className="overflow-hidden"
                  >
                    <p className="font-clash pt-4 text-[16px] leading-[25px] font-normal text-[var(--fh-text-secondary)] sm:text-[18px] sm:leading-[27px]">
                      {item.answer}
                    </p>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
