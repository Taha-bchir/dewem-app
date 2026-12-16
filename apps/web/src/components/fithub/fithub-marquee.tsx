'use client';

import { useState } from 'react';

const BRAND_LOGOS = [
  { src: '/fithub/brand-1.svg', alt: 'Partner brand 1', width: 110 },
  { src: '/fithub/brand-2.svg', alt: 'Partner brand 2', width: 92 },
  { src: '/fithub/brand-3.svg', alt: 'Partner brand 3', width: 79 },
  { src: '/fithub/brand-4.svg', alt: 'Partner brand 4', width: 91 },
  { src: '/fithub/brand-5.svg', alt: 'Partner brand 5', width: 129 },
] as const;

export function FithubMarquee() {
  const [paused, setPaused] = useState(false);

  return (
    <section
      aria-label="Featured partners"
      className="px-5 py-[48px] md:px-[30px] md:py-[60px]"
    >
      <div
        data-paused={paused ? 'true' : 'false'}
        className="fithub-marquee-container relative mx-auto h-[36px] w-full max-w-[924px] overflow-hidden"
      >
        {/* Keyboard-accessible pause toggle without altering visual layout */}
        <button
          type="button"
          onClick={() => setPaused((prev) => !prev)}
          className="sr-only focus:not-sr-only focus:absolute focus:top-0 focus:left-1/2 focus:z-20 focus:-translate-x-1/2 focus:rounded-full focus:bg-[var(--fh-surface)] focus:px-3 focus:py-1 focus:text-xs focus:font-medium focus:text-[var(--fh-text)] focus:shadow"
        >
          {paused ? 'Resume partner logos' : 'Pause partner logos'}
        </button>

        <div className="fithub-marquee-track items-center gap-[47px]">
          {[0, 1, 2, 3].map((copyIdx) => (
            <div
              key={copyIdx}
              aria-hidden={copyIdx > 0}
              className="flex shrink-0 items-center gap-[47px]"
            >
              {BRAND_LOGOS.map((logo) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={`${copyIdx}-${logo.src}`}
                  src={logo.src}
                  alt={copyIdx === 0 ? logo.alt : ''}
                  width={logo.width}
                  height={36}
                  className="h-[36px] w-auto shrink-0 opacity-85 transition-opacity hover:opacity-100 dark:invert dark:opacity-75 dark:hover:opacity-100"
                />
              ))}
            </div>
          ))}
        </div>

        {/* Left & Right edge fades */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 z-10 h-[36px] w-[72px] sm:w-[113px]"
          style={{
            background:
              'linear-gradient(90deg, rgb(var(--fh-bg-rgb)) 0%, rgba(var(--fh-bg-rgb), 0) 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 z-10 h-[36px] w-[72px] sm:w-[113px]"
          style={{
            background:
              'linear-gradient(270deg, rgb(var(--fh-bg-rgb)) 0%, rgba(var(--fh-bg-rgb), 0) 100%)',
          }}
        />
      </div>
    </section>
  );
}
