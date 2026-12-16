'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

const TELEMETRY_GLYPHS = '0123456789ABCDEF/+×·#%■';

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

type DitherChar = {
  char: string;
  settled: boolean;
};

function toSettledChars(text: string): DitherChar[] {
  return text.split('').map((char) => ({ char, settled: true }));
}

/**
 * Hardware-style character dither decode with crimson scrambling glyphs
 * and optional hover replay / key-driven re-trigger.
 */
export function DitherText({
  text,
  className,
  showCursor = false,
  durationMs = 680,
  delayMs = 0,
  triggerOnMount = false,
  replayOnHover = false,
  scrambleKey,
}: {
  text: string;
  className?: string;
  showCursor?: boolean;
  durationMs?: number;
  delayMs?: number;
  triggerOnMount?: boolean;
  replayOnHover?: boolean;
  scrambleKey?: string | number;
}) {
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const frameRef = useRef(0);
  const [chars, setChars] = useState<DitherChar[]>(() => toSettledChars(text));

  const startScramble = useCallback(
    (customDuration = durationMs, customDelay = delayMs) => {
      if (prefersReducedMotion()) {
        return;
      }

      cancelAnimationFrame(frameRef.current);
      const startAt = performance.now() + customDelay;

      const tick = (now: number) => {
        if (now < startAt) {
          frameRef.current = requestAnimationFrame(tick);
          return;
        }

        const elapsed = now - startAt;
        const progress = Math.min(elapsed / customDuration, 1);
        const settledCount = Math.floor(progress * text.length);

        if (progress >= 1) {
          setChars(toSettledChars(text));
          return;
        }

        const next: DitherChar[] = text.split('').map((char, index) => {
          if (char === ' ' || char === '\n' || index < settledCount) {
            return { char, settled: true };
          }
          const glyphIndex =
            (index * 11 + Math.floor(elapsed / 32)) % TELEMETRY_GLYPHS.length;
          return {
            char: TELEMETRY_GLYPHS[glyphIndex] ?? char,
            settled: false,
          };
        });

        setChars(next);
        frameRef.current = requestAnimationFrame(tick);
      };

      frameRef.current = requestAnimationFrame(tick);
    },
    [delayMs, durationMs, text],
  );

  useEffect(() => {
    const node = containerRef.current;
    if (!node || prefersReducedMotion()) {
      return;
    }

    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    if (triggerOnMount || scrambleKey !== undefined) {
      timeoutId = setTimeout(() => startScramble(), 16);
      return () => {
        if (timeoutId) clearTimeout(timeoutId);
        cancelAnimationFrame(frameRef.current);
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          startScramble();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
      if (timeoutId) clearTimeout(timeoutId);
      cancelAnimationFrame(frameRef.current);
    };
  }, [scrambleKey, startScramble, triggerOnMount]);

  return (
    <span
      ref={containerRef}
      onMouseEnter={replayOnHover ? () => startScramble(360, 0) : undefined}
      className={cn('inline-block', className)}
    >
      <span aria-hidden="true">
        {chars.map((item, idx) =>
          item.settled ? (
            item.char
          ) : (
            <span key={idx} className="text-primary">
              {item.char}
            </span>
          ),
        )}
      </span>
      <span className="sr-only">{text}</span>
      {showCursor ? (
        <span
          aria-hidden="true"
          className="bg-primary animate-cursor-blink ml-1.5 inline-block h-[0.84em] w-[0.46em] align-[-0.08em]"
        />
      ) : null}
    </span>
  );
}

/**
 * Scroll-triggered architectural reveal with directional & scale motion.
 */
export function ScrollReveal({
  children,
  className,
  delayMs = 0,
  variant = 'up',
}: {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  variant?: 'up' | 'curtain' | 'scale';
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) {
      return;
    }

    if (prefersReducedMotion()) {
      const frame = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  if (variant === 'curtain') {
    return (
      <div
        ref={ref}
        style={{ transitionDelay: `${delayMs}ms` }}
        className={cn(
          'transition-[opacity,transform,clip-path] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[opacity,transform,clip-path]',
          visible
            ? 'translate-y-0 scale-100 opacity-100 [clip-path:inset(0_0_0_0)]'
            : 'translate-y-4 scale-[1.03] opacity-20 [clip-path:inset(14%_0_0_0)]',
          className,
        )}
      >
        {children}
      </div>
    );
  }

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={cn(
        'transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[opacity,transform]',
        visible
          ? 'translate-y-0 scale-100 opacity-100'
          : variant === 'scale'
            ? 'translate-y-5 scale-[0.96] opacity-0'
            : 'translate-y-7 opacity-0',
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * Hardware shutter/reticle cursor (`pointer: fine` only) with click pulse and
 * dynamic hover labels via `[data-cursor-label="..."]`.
 */
export function PrecisionReticle() {
  const ringRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      prefersReducedMotion() ||
      !window.matchMedia('(pointer: fine)').matches
    ) {
      return;
    }

    const ring = ringRef.current;
    const labelEl = labelRef.current;
    if (!ring || !labelEl) return;

    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let active = false;
    let hovered = false;
    let pressed = false;
    let currentLabel = '';
    let rafId = 0;

    const render = () => {
      currentX += (targetX - currentX) * 0.22;
      currentY += (targetY - currentY) * 0.22;
      const scale = pressed ? 0.78 : hovered ? 1.5 : 1;

      ring.style.opacity = active ? '1' : '0';
      ring.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%) scale(${scale})`;
      ring.dataset.engaged = hovered ? 'true' : 'false';

      if (
        Math.abs(targetX - currentX) > 0.2 ||
        Math.abs(targetY - currentY) > 0.2
      ) {
        rafId = requestAnimationFrame(render);
      } else {
        rafId = 0;
      }
    };

    const kick = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(render);
      }
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      targetX = event.clientX;
      targetY = event.clientY;
      active = true;

      const el = event.target as HTMLElement | null;
      const interactive = el?.closest(
        'a, button, [role="button"], [role="tab"], input[type="range"], [data-cursor-label]',
      ) as HTMLElement | null;

      hovered = Boolean(interactive);
      const nextLabel =
        interactive?.getAttribute('data-cursor-label') ??
        (interactive ? 'OPEN' : '');

      if (nextLabel !== currentLabel) {
        currentLabel = nextLabel;
        labelEl.textContent = nextLabel;
        labelEl.style.opacity = nextLabel ? '1' : '0';
      }

      kick();
    };

    const onDown = () => {
      pressed = true;
      kick();
    };

    const onUp = () => {
      pressed = false;
      kick();
    };

    const onLeave = () => {
      active = false;
      kick();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.removeEventListener('mouseleave', onLeave);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      className="border-primary/70 data-[engaged=true]:border-primary data-[engaged=true]:bg-primary/12 pointer-events-none fixed left-0 top-0 z-50 hidden size-8 rounded-full border opacity-0 transition-[background-color,border-color] duration-150 lg:flex lg:items-center lg:justify-center"
    >
      <span className="bg-primary size-1 rounded-full" />
      <span
        ref={labelRef}
        className="bg-primary text-primary-foreground pointer-events-none absolute left-9 top-1/2 -translate-y-1/2 whitespace-nowrap px-1.5 py-0.5 font-mono text-[8px] font-semibold uppercase tracking-[0.14em] opacity-0 transition-opacity duration-150"
      />
    </div>
  );
}

export type TickDialOption = {
  id: string;
  label: string;
  code: string;
};

/**
 * Mechanical tick-mark dial selector with sliding crimson indicator bar.
 */
export function TickDial({
  options,
  value,
  onChange,
  ariaLabel = 'Select mode',
  className,
}: {
  options: readonly TickDialOption[];
  value: string;
  onChange: (id: string) => void;
  ariaLabel?: string;
  className?: string;
}) {
  const activeIndex = Math.max(
    0,
    options.findIndex((option) => option.id === value),
  );
  const count = Math.max(options.length, 1);

  return (
    <div className={cn('border-border bg-card relative border', className)}>
      {/* Animated sliding crimson top rail */}
      <div
        aria-hidden="true"
        className="bg-border/40 relative hidden h-1 w-full overflow-hidden md:block"
      >
        <div
          style={{
            width: `${100 / count}%`,
            transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
          }}
          className="bg-primary h-full transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
        />
      </div>

      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex items-stretch overflow-x-auto"
      >
        {options.map((option) => {
          const isActive = option.id === value;

          return (
            <button
              key={option.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              data-cursor-label="DIAL"
              onClick={() => onChange(option.id)}
              className={cn(
                'border-border group relative flex min-w-max flex-1 cursor-pointer flex-col items-center justify-between gap-2 border-r px-3.5 py-2.5 text-left transition-colors duration-200 last:border-r-0',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
              )}
            >
              <div className="flex w-full items-center justify-between gap-3 font-mono text-[10px] tracking-[0.14em]">
                <span>{option.code}</span>
                <span
                  aria-hidden="true"
                  className={cn(
                    'size-1.5 rounded-full transition-transform duration-200',
                    isActive
                      ? 'bg-primary-foreground scale-125'
                      : 'bg-border group-hover:bg-primary/70',
                  )}
                />
              </div>

              <span className="font-mono text-[11px] font-semibold tracking-[0.1em]">
                {option.label}
              </span>

              <div
                aria-hidden="true"
                className="flex w-full items-end justify-between gap-1 pt-0.5"
              >
                {[0, 1, 2, 3, 4].map((tick) => (
                  <span
                    key={tick}
                    className={cn(
                      'w-px transition-all duration-200',
                      tick === 2 ? 'h-3' : 'h-1.5',
                      isActive
                        ? 'bg-primary-foreground/90'
                        : 'bg-border group-hover:bg-muted-foreground/70',
                    )}
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
