'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';

import { DawemMark } from '@/components/dawem-logo';
import { cn } from '@/lib/utils';

export function DewemBrandLogo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 select-none', className)}>
      <DawemMark className="size-7" label="" />
      <span className="font-clash text-[22px] leading-none font-semibold tracking-[-0.03em] text-[var(--fh-text)]">
        Dewem
      </span>
    </span>
  );
}

export const FITHUB_EASE = [0.3, 0, 0.2, 1] as const;

type WordRevealProps = {
  text: string;
  className?: string;
  trigger?: 'mount' | 'view';
  delayOffset?: number;
  stagger?: number;
};

/**
 * Splits a heading into words and reveals each word with staggered blur + rise
 * matching Framer's appear & scroll text reveal.
 */
export function WordReveal({
  text,
  className,
  trigger = 'view',
  delayOffset = 0,
  stagger = 0.055,
}: WordRevealProps) {
  const prefersReduced = useReducedMotion();
  const words = text.split(' ');

  if (prefersReduced) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={cn('inline', className)}>
      {words.map((word, index) => {
        const delay = delayOffset + index * stagger;
        const transition = {
          duration: 0.65,
          delay,
          ease: FITHUB_EASE,
        };

        return (
          <span key={`${word}-${index}`} className="inline-block">
            <motion.span
              className="inline-block will-change-[transform,opacity,filter]"
              initial={{ opacity: 0, y: 20, filter: 'blur(6px)' }}
              {...(trigger === 'mount'
                ? { animate: { opacity: 1, y: 0, filter: 'blur(0px)' } }
                : {
                    whileInView: { opacity: 1, y: 0, filter: 'blur(0px)' },
                    viewport: { once: true, amount: 0.2 },
                  })}
              transition={transition}
            >
              {word}
            </motion.span>
            {index < words.length - 1 ? '\u00A0' : null}
          </span>
        );
      })}
    </span>
  );
}

type SectionHeaderProps = {
  pill: string;
  title: string;
  subtitle: string;
  className?: string;
};

/**
 * Centered pill + 52px Clash Grotesk heading + Inter Tight subtitle shared
 * across all Fithub landing page sections.
 */
export function SectionHeader({
  pill,
  title,
  subtitle,
  className,
}: SectionHeaderProps) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 36 }}
      whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.75, ease: FITHUB_EASE }}
      className={cn(
        'mx-auto flex max-w-[740px] flex-col items-center text-center',
        className,
      )}
    >
      <span
        className="font-inter-tight inline-flex items-center justify-center rounded-[50px] border border-transparent bg-[var(--fh-surface)] px-[24px] py-[10px] text-[16px] leading-[24px] font-normal text-[var(--fh-text)] shadow-[0_2px_12px_rgba(0,0,0,0.03)] dark:border-white/10"
      >
        {pill}
      </span>

      <h2 className="font-clash mt-5 text-[32px] leading-[1.22] font-medium tracking-[-0.02em] text-[var(--fh-text)] md:text-[42px] xl:text-[52px] xl:leading-[1.25] xl:tracking-[-1.04px]">
        <WordReveal text={title} trigger="view" />
      </h2>

      <p className="font-inter-tight mt-4 max-w-[540px] text-[16px] leading-[24px] font-normal text-[var(--fh-text-secondary)]">
        {subtitle}
      </p>
    </motion.div>
  );
}

function DiagonalArrowIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('size-6', className)}
    >
      <path
        d="M7 17L17 7M17 7H8M17 7V16"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type BouncyButtonProps = {
  href?: string;
  label?: string;
  variant?: 'default' | 'inverted';
  className?: string;
  onClick?: () => void;
};

/**
 * Fithub's signature pill CTA with an expanding inner circle (`3px -> 45px`)
 * and dual diagonal arrows that shoot across on hover.
 */
export function BouncyButton({
  href = '/contact',
  label = 'Get Started',
  variant = 'default',
  className,
  onClick,
}: BouncyButtonProps) {
  const [hovered, setHovered] = useState(false);
  const prefersReduced = useReducedMotion();
  const isInverted = variant === 'inverted';

  const content = (
    <motion.span
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      whileTap={prefersReduced ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.2, ease: FITHUB_EASE }}
      className={cn(
        'font-clash group relative inline-flex h-[55px] items-center justify-between gap-[10px] rounded-[40px] py-[5px] pr-[5px] pl-[25px] text-[16px] leading-[24px] font-medium tracking-[-0.32px] select-none transition-shadow duration-300',
        isInverted
          ? 'bg-white text-black shadow-[0_8px_24px_rgba(0,0,0,0.12)]'
          : 'bg-[#C35439] text-white shadow-[0_8px_24px_rgba(195,84,57,0.24)]',
        className,
      )}
    >
      <span className="whitespace-nowrap">{label}</span>

      <span
        className={cn(
          'relative flex size-[45px] shrink-0 items-center justify-center overflow-hidden rounded-full',
          isInverted ? 'bg-black' : 'bg-white',
        )}
      >
        {/* Expanding inner circle */}
        <motion.span
          aria-hidden="true"
          animate={
            hovered && !prefersReduced
              ? { scale: 18, opacity: 1 }
              : { scale: 0, opacity: 0 }
          }
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            'pointer-events-none absolute size-[3px] rounded-full',
            isInverted ? 'bg-[#C35439]' : 'bg-black',
          )}
        />

        {/* Default arrow (exits top-right) */}
        <motion.span
          aria-hidden="true"
          animate={
            hovered && !prefersReduced
              ? { x: 24, y: -24, opacity: 0 }
              : { x: 0, y: 0, opacity: 1 }
          }
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            'relative z-10 flex items-center justify-center',
            isInverted ? 'text-white' : 'text-black',
          )}
        >
          <DiagonalArrowIcon />
        </motion.span>

        {/* Hover arrow (enters bottom-left) */}
        <motion.span
          aria-hidden="true"
          animate={
            hovered && !prefersReduced
              ? { x: 0, y: 0, opacity: 1 }
              : { x: -24, y: 24, opacity: 0 }
          }
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="absolute z-10 flex items-center justify-center text-white"
        >
          <DiagonalArrowIcon />
        </motion.span>
      </span>
    </motion.span>
  );

  if (onClick && !href) {
    return (
      <button type="button" onClick={onClick} className="cursor-pointer">
        {content}
      </button>
    );
  }

  return (
    <Link
      href={href}
      className="inline-block rounded-[40px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C35439]"
    >
      {content}
    </Link>
  );
}

type RollButtonProps = {
  href?: string;
  label?: string;
  variant?: 'muted' | 'accent';
  className?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
  onClick?: () => void;
};

/**
 * Full-width pill CTA with stacked dual text rolling vertically on hover.
 */
export function RollButton({
  href,
  label = 'Get Started',
  variant = 'muted',
  className,
  type = 'button',
  disabled = false,
  onClick,
}: RollButtonProps) {
  const [hovered, setHovered] = useState(false);
  const prefersReduced = useReducedMotion();
  const isAccent = variant === 'accent';

  const inner = (
    <span
      className={cn(
        'font-clash relative flex h-[60px] w-full items-center justify-center overflow-hidden rounded-full px-6 text-[16px] leading-[24px] font-medium tracking-[-0.32px] transition-colors duration-300',
        isAccent
          ? 'bg-[#C35439] text-white hover:bg-[#b2472e]'
          : 'bg-[var(--fh-surface-muted)] text-[var(--fh-text)] hover:bg-[#e7e7e7] dark:hover:bg-[#2a2a34]',
        disabled && 'cursor-not-allowed opacity-65',
        className,
      )}
    >
      <span className="relative block h-[24px] overflow-hidden">
        <motion.span
          animate={
            hovered && !prefersReduced ? { y: '-100%' } : { y: '0%' }
          }
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="block leading-[24px]"
        >
          {label}
        </motion.span>
        <motion.span
          aria-hidden="true"
          animate={hovered && !prefersReduced ? { y: '-100%' } : { y: '0%' }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="block leading-[24px]"
        >
          {label}
        </motion.span>
      </span>
    </span>
  );

  if (href) {
    return (
      <Link
        href={href}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        className="block w-full rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C35439]"
      >
        {inner}
      </Link>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      className="block w-full cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C35439]"
    >
      {inner}
    </button>
  );
}

/**
 * Interactive repeating dot-grid backdrop (`56px × 56px`) with a cursor-following
 * 800px radial terracotta spotlight masked into the dots.
 */
export function DotGridBackground({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const spotlightRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const spotlight = spotlightRef.current;
    if (!container || !spotlight) return;

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (reducedMotion || !finePointer) return;

    let targetX = -9999;
    let targetY = -9999;
    let currentX = -9999;
    let currentY = -9999;
    let active = false;
    let rafId = 0;

    const render = () => {
      currentX += (targetX - currentX) * 0.24;
      currentY += (targetY - currentY) * 0.24;

      spotlight.style.opacity = active ? '1' : '0';
      spotlight.style.transform = `translate3d(${currentX - 400}px, ${currentY - 400}px, 0)`;

      if (
        Math.abs(targetX - currentX) > 0.4 ||
        Math.abs(targetY - currentY) > 0.4
      ) {
        rafId = requestAnimationFrame(render);
      } else {
        rafId = 0;
      }
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const rect = container.getBoundingClientRect();
      const nextX = event.clientX - rect.left;
      const nextY = event.clientY - rect.top;

      if (!active) {
        currentX = nextX;
        currentY = nextY;
      }
      targetX = nextX;
      targetY = nextY;
      active = true;
      if (!rafId) rafId = requestAnimationFrame(render);
    };

    const onLeave = () => {
      active = false;
      spotlight.style.opacity = '0';
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      {/* Base dot pattern layer */}
      <div
        aria-hidden="true"
        className="fithub-dot-mask pointer-events-none absolute inset-0 bg-[#C35439]/20 dark:bg-[#E06D50]/25"
      />

      {/* Cursor-follow glowing dots layer */}
      <div
        aria-hidden="true"
        className="fithub-dot-mask pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          ref={spotlightRef}
          className="fithub-spotlight-mask pointer-events-none absolute top-0 left-0 size-[800px] rounded-full bg-[#C35439]/45 opacity-0 transition-opacity duration-300 dark:bg-[#E06D50]/60"
        />
      </div>

      <div className="relative z-10">{children}</div>
    </div>
  );
}

type ThemeImageProps = {
  lightSrc: string;
  darkSrc: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
  darkClassName?: string;
};

/**
 * Renders paired light and dark asset variants toggled purely via CSS `.dark`
 * so theme switches are instantaneous with zero hydration flicker.
 */
export function ThemeImage({
  lightSrc,
  darkSrc,
  alt,
  width,
  height,
  className,
  darkClassName,
}: ThemeImageProps) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={lightSrc}
        alt={alt}
        width={width}
        height={height}
        className={cn('dark:hidden', className)}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={darkSrc}
        alt={alt}
        width={width}
        height={height}
        className={cn('hidden dark:block', className, darkClassName)}
      />
    </>
  );
}
