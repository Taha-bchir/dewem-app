'use client';

import { useRef } from 'react';
import Link from 'next/link';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';

import {
  BouncyButton,
  DewemBrandLogo,
  FITHUB_EASE,
  ThemeImage,
  WordReveal,
} from './fithub-motion';

export function FithubCtaBanner() {
  const prefersReduced = useReducedMotion();
  const bannerRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: bannerRef,
    offset: ['start end', 'end start'],
  });
  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 24,
  });
  const ctaPhoneY = useTransform(smoothScroll, [0, 1], [60, -8]);

  return (
    <section className="px-5 pb-[80px] md:px-[30px] md:pb-[120px]">
      <motion.div
        ref={bannerRef}
        initial={prefersReduced ? false : { opacity: 0, y: 48 }}
        whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.8, ease: FITHUB_EASE }}
        className="mx-auto grid min-h-[540px] max-w-[1320px] grid-cols-1 items-center gap-10 overflow-hidden rounded-[30px] bg-[#C35439] px-6 pt-10 pb-0 sm:px-10 lg:min-h-[612px] lg:grid-cols-[437px_1fr] lg:px-14 lg:pt-12"
      >
        {/* Left iPhone mockup */}
        <motion.div
          style={prefersReduced ? undefined : { y: ctaPhoneY }}
          className="order-last mx-auto w-full max-w-[360px] self-end lg:order-none lg:max-w-[437px]"
        >
          <ThemeImage
            lightSrc="/fithub/cta-phone.png"
            darkSrc="/fithub/cta-phone-dark.png"
            alt="Dewem Goals and Challenges screen showing 85% completion"
            width={437}
            height={512}
            className="h-auto w-full select-none"
          />
        </motion.div>

        {/* Right Copy + Inverted Bouncy CTA */}
        <div className="flex flex-col items-start lg:pb-10">
          <h2 className="font-clash text-[36px] leading-[1.18] font-medium text-white md:text-[42px] xl:text-[62px] xl:leading-[74.4px]">
            <WordReveal text="Dewem – Build Better" trigger="view" />
          </h2>

          <p className="font-clash mt-4 max-w-[540px] text-[16px] leading-[25px] font-normal text-[#ECECEC] sm:text-[18px] sm:leading-[27px]">
            Train with precision. Eat with purpose. Progress with clarity. يلاّ
            نبداو اليوم و داوم على هدفك!
          </p>

          <div className="mt-8">
            <BouncyButton
              href="/register"
              label="Get Started"
              variant="inverted"
            />
          </div>
        </div>
      </motion.div>
    </section>
  );
}

const FOOTER_COLUMNS = [
  {
    heading: 'Links',
    items: [
      { label: 'Features', href: '/#features', external: false },
      { label: 'How it Works', href: '/#how-it-works', external: false },
      { label: 'Pricing', href: '/#pricing', external: false },
      { label: 'Contact Us', href: '/contact', external: false },
    ],
  },
  {
    heading: 'Workspace',
    items: [
      { label: 'Sign in', href: '/login', external: false },
      { label: 'Create Account', href: '/register', external: false },
      { label: 'Train', href: '/train', external: false },
      { label: 'Nutrition', href: '/nutrition', external: false },
    ],
  },
  {
    heading: 'Legal',
    items: [
      { label: 'Privacy Policy', href: '/#faq', external: false },
      { label: 'Terms of Use', href: '/#pricing', external: false },
    ],
  },
] as const;

export function FithubFooter() {
  return (
    <footer className="fithub-warm-gradient relative overflow-hidden px-5 pt-[60px] pb-[40px] md:px-[30px]">
      {/* Soft shadow texture image overlay */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/fithub/footer-overlay.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 mix-blend-multiply dark:opacity-15 dark:mix-blend-soft-light"
      />

      <div className="relative z-10 mx-auto max-w-[1320px]">
        <div className="flex flex-col justify-between gap-12 border-b border-black/10 pb-14 dark:border-white/10 md:flex-row">
          <div>
            <Link
              href="/#home"
              aria-label="Dewem home"
              className="inline-block rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C35439]"
            >
              <DewemBrandLogo />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:gap-20">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.heading}>
                <h3 className="font-clash mb-4 text-[16px] leading-[24px] font-medium tracking-[-0.32px] text-[var(--fh-text-muted)]">
                  {col.heading}
                </h3>
                <ul className="flex flex-col gap-3">
                  {col.items.map((item) => (
                    <li key={item.label}>
                      {item.external ? (
                        <a
                          href={item.href}
                          target="_blank"
                          rel="noreferrer"
                          className="font-clash text-[18px] leading-[27px] font-medium text-[var(--fh-text)] transition-colors duration-200 hover:text-[#C35439]"
                        >
                          {item.label}
                        </a>
                      ) : (
                        <Link
                          href={item.href}
                          className="font-clash text-[18px] leading-[27px] font-medium text-[var(--fh-text)] transition-colors duration-200 hover:text-[#C35439]"
                        >
                          {item.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Copyright Row */}
        <div className="flex flex-col items-center justify-between gap-3 pt-7 text-[15px] leading-[24px] sm:flex-row sm:text-[16px]">
          <p className="font-clash text-[var(--fh-text-muted)]">
            © 2026 Dewem. All rights reserved. · داوم
          </p>
          <p className="font-clash text-[var(--fh-text-muted)]">
            Made with purpose for{' '}
            <span className="font-medium text-[var(--fh-text)]">
              Tunisia · تونس
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
