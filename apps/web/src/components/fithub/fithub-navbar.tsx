'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

import { BouncyButton, DewemBrandLogo, FITHUB_EASE } from './fithub-motion';
import { FithubThemeToggle } from './fithub-theme-toggle';

const NAV_LINKS = [
  { label: 'Features', href: '/#features' },
  { label: 'Compare', href: '/#comparison' },
  { label: 'Pricing', href: '/#pricing' },
  { label: 'FAQ', href: '/#faq' },
] as const;

/**
 * Floating pill navbar on desktop/tablet (`740px` -> `1311px`) and full-width
 * top bar with terracotta menu toggle on mobile (`< 768px`).
 */
export function FithubNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const prefersReduced = useReducedMotion();

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50">
      {/* Desktop & Tablet floating pill */}
      <div className="hidden justify-center px-5 pt-4 md:flex">
        <nav
          aria-label="Primary"
          className="pointer-events-auto flex h-[67px] w-full max-w-[740px] items-center justify-between rounded-full border border-transparent bg-[var(--fh-surface)] py-[6px] pr-[6px] pl-[24px] shadow-[0_6px_28px_rgba(0,0,0,0.05)] transition-colors duration-300 dark:border-white/10 dark:shadow-[0_12px_36px_rgba(0,0,0,0.45)] xl:max-w-[1311px]"
        >
          <Link
            href="/#home"
            aria-label="Dewem home"
            className="flex shrink-0 items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C35439]"
          >
            <DewemBrandLogo />
          </Link>

          <ul className="flex items-center gap-6 xl:gap-[40px]">
            {NAV_LINKS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="font-manrope text-[16px] leading-[22.4px] font-medium text-[var(--fh-text-muted)] transition-colors duration-200 hover:text-[var(--fh-text)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C35439]"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="font-manrope hidden px-3 text-[15px] font-medium text-[var(--fh-text-muted)] transition-colors hover:text-[var(--fh-text)] lg:inline-block"
            >
              Sign in
            </Link>
            <FithubThemeToggle />
            <BouncyButton
              href="/register"
              label="Get Started"
              className="w-[165px]"
            />
          </div>
        </nav>
      </div>

      {/* Mobile top bar + drawer */}
      <div className="pointer-events-auto md:hidden">
        <div className="flex h-[68px] items-center justify-between border-b border-[var(--fh-border)] bg-[var(--fh-surface)] px-5 shadow-[0_4px_18px_rgba(0,0,0,0.04)] transition-colors duration-300">
          <Link
            href="/#home"
            aria-label="Dewem home"
            onClick={() => setMobileOpen(false)}
          >
            <DewemBrandLogo />
          </Link>

          <div className="flex items-center gap-2.5">
            <FithubThemeToggle className="size-[44px]" />
            <button
              type="button"
              aria-expanded={mobileOpen}
              aria-controls="fithub-mobile-menu"
              aria-label={
                mobileOpen ? 'Close navigation menu' : 'Open navigation menu'
              }
              onClick={() => setMobileOpen((prev) => !prev)}
              className="flex size-[44px] cursor-pointer flex-col items-center justify-center gap-[5px] rounded-full bg-[#C35439] text-white transition-transform active:scale-95"
            >
              <span
                className={`block h-[2px] w-[18px] rounded-full bg-white transition-transform duration-200 ${
                  mobileOpen ? 'translate-y-[3.5px] rotate-45' : ''
                }`}
              />
              <span
                className={`block h-[2px] w-[18px] rounded-full bg-white transition-transform duration-200 ${
                  mobileOpen ? '-translate-y-[3.5px] -rotate-45' : ''
                }`}
              />
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileOpen ? (
            <motion.nav
              id="fithub-mobile-menu"
              aria-label="Mobile navigation"
              initial={prefersReduced ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={prefersReduced ? undefined : { opacity: 0, height: 0 }}
              transition={{ duration: 0.28, ease: FITHUB_EASE }}
              className="overflow-hidden border-b border-[var(--fh-border)] bg-[var(--fh-surface)] px-5 shadow-[0_16px_40px_rgba(0,0,0,0.12)]"
            >
              <ul className="flex flex-col gap-1 pt-3 pb-4">
                {NAV_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="font-manrope block rounded-xl px-3 py-3 text-[16px] font-medium text-[var(--fh-text-muted)] transition-colors hover:bg-[var(--fh-surface-muted)] hover:text-[var(--fh-text)]"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="font-manrope block rounded-xl px-3 py-3 text-[16px] font-medium text-[var(--fh-text-muted)] transition-colors hover:bg-[var(--fh-surface-muted)] hover:text-[var(--fh-text)]"
                  >
                    Sign in
                  </Link>
                </li>
              </ul>
              <div className="pb-5">
                <BouncyButton
                  href="/register"
                  label="Get Started"
                  className="w-full"
                />
              </div>
            </motion.nav>
          ) : null}
        </AnimatePresence>
      </div>
    </header>
  );
}
