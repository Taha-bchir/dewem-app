'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  Sparkles,
  Target,
} from 'lucide-react';
import Image from 'next/image';
import type { TouchEvent } from 'react';

import { Button } from '@/components/ui/button';

const ONBOARDING_STORAGE_KEY = 'dewem:onboarding-completed:v1';

const onboardingSlides = [
  {
    eyebrow: 'COACHING',
    title: 'Coaching that',
    highlight: 'sees your potential.',
    description:
      'Get encouragement and guidance from people who help you find your own kind of strong.',
    icon: Sparkles,
    image: '/images/onboarding-coaching.jpg',
    imageAlt: 'A fitness coach encouraging a member during a workout.',
    photoTitle: 'A coach in your corner',
    photoDetail: 'Support that moves with you',
  },
  {
    eyebrow: 'NOURISHMENT',
    title: 'Fuel your',
    highlight: 'everyday energy.',
    description:
      'Build balanced habits around food and wellbeing—without chasing perfect days.',
    icon: Target,
    image: '/images/onboarding-nutrition.jpg',
    imageAlt: 'A fresh, colorful salad served as a balanced meal.',
    photoTitle: 'Nourish for real life',
    photoDetail: 'Good habits, one choice at a time',
  },
  {
    eyebrow: 'STRENGTH',
    title: 'Build strength.',
    highlight: 'Your way. Your pace.',
    description:
      'Make room for steady progress, celebrate small wins, and discover what your body can do.',
    icon: Heart,
    image: '/images/onboarding-strength.jpg',
    imageAlt: 'An athlete preparing for a barbell strength exercise.',
    photoTitle: 'Show up for yourself',
    photoDetail: 'Every rep is progress',
  },
] as const;

type GateState = 'checking' | 'welcome' | 'unavailable' | 'complete';

function getSlide(index: number) {
  const slide = onboardingSlides[index];
  if (!slide) {
    throw new RangeError(`Welcome slide index is out of range: ${index}`);
  }
  return slide;
}

function getOnboardingState(): 'welcome' | 'complete' | 'unavailable' {
  try {
    return window.localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'true'
      ? 'complete'
      : 'welcome';
  } catch {
    return 'unavailable';
  }
}

function OnboardingPhotoCarousel({
  slide,
  onPrevious,
  onNext,
  onTouchStart,
  onTouchEnd,
}: {
  slide: number;
  onPrevious: () => void;
  onNext: () => void;
  onTouchStart: (event: TouchEvent<HTMLDivElement>) => void;
  onTouchEnd: (event: TouchEvent<HTMLDivElement>) => void;
}) {
  const slideContent = getSlide(slide);
  const Icon = slideContent.icon;

  return (
    <div
      className="relative mx-auto h-[14rem] w-full max-w-[25rem] touch-pan-y sm:h-[24rem] lg:h-[34rem] lg:max-w-[35rem]"
      role="region"
      aria-label="Dewem coaching and wellness photos"
      aria-roledescription="carousel"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="bg-primary/20 absolute -inset-2 rounded-[2rem] blur-2xl" />
      <div className="relative h-full w-full overflow-hidden rounded-[1.6rem] border border-white/15 bg-white/5 shadow-2xl shadow-black/35 sm:rounded-[2rem]">
        <Image
          src={slideContent.image}
          alt={slideContent.imageAlt}
          fill
          loading="eager"
          sizes="(min-width: 1024px) 48vw, 100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/20" />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3 sm:p-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/35 px-3 py-2 text-[10px] font-semibold tracking-[0.16em] text-white backdrop-blur-md sm:text-xs">
            <Icon className="text-primary size-3.5" />
            {slideContent.eyebrow}
          </span>
          <span className="rounded-full border border-white/15 bg-black/30 px-3 py-2 text-[10px] font-medium text-white/80 backdrop-blur-md">
            0{slide + 1} / 0{onboardingSlides.length}
          </span>
        </div>
        <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-2 sm:bottom-6 sm:left-6 sm:right-6">
          <div className="min-w-0">
            <p className="text-primary text-[10px] font-semibold tracking-[0.18em] sm:text-xs">
              {slideContent.photoDetail}
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-white sm:text-3xl">
              {slideContent.photoTitle}
            </h2>
          </div>
          <span className="mb-1 inline-flex shrink-0 items-center gap-1 text-[9px] font-semibold tracking-[0.15em] text-white/75 sm:text-[10px]">
            SWIPE <ArrowRight className="size-3.5" />
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onPrevious}
        aria-label="Previous photo"
        className="focus-visible:ring-primary focus-visible:ring-offset-dewem-ink absolute left-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white shadow-lg backdrop-blur-md transition hover:bg-black/70 focus-visible:ring-2 focus-visible:ring-offset-2"
      >
        <ChevronLeft className="size-5" />
      </button>
      <button
        type="button"
        onClick={onNext}
        aria-label="Next photo"
        className="focus-visible:ring-primary focus-visible:ring-offset-dewem-ink absolute right-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white shadow-lg backdrop-blur-md transition hover:bg-black/70 focus-visible:ring-2 focus-visible:ring-offset-2"
      >
        <ChevronRight className="size-5" />
      </button>
    </div>
  );
}

function StorageUnavailable({ onRetry }: { onRetry: () => void }) {
  return (
    <main className="bg-background text-foreground flex min-h-svh items-center justify-center px-5 py-10">
      <section
        className="bg-card w-full max-w-md rounded-3xl border p-7 text-center shadow-xl sm:p-9"
        role="alert"
      >
        <div className="bg-accent text-primary mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl">
          <Activity className="size-7" />
        </div>
        <h1 className="text-2xl font-semibold">Welcome to Dewem</h1>
        <p className="text-muted-foreground mt-3 text-sm leading-6">
          Your browser isn’t allowing us to save that you’ve completed the
          welcome steps. Enable site storage and try again to continue.
        </p>
        <Button type="button" className="mt-6 w-full" onClick={onRetry}>
          Try again
        </Button>
      </section>
    </main>
  );
}

function WelcomeExperience({ onComplete }: { onComplete: () => void }) {
  const router = useRouter();
  const [activeSlide, setActiveSlide] = useState(0);
  const [storageError, setStorageError] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const slide = getSlide(activeSlide);
  const isLastSlide = activeSlide === onboardingSlides.length - 1;

  function showPreviousSlide() {
    setActiveSlide((current) => Math.max(current - 1, 0));
  }

  function showNextSlide() {
    setActiveSlide((current) =>
      Math.min(current + 1, onboardingSlides.length - 1),
    );
  }

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    touchStartX.current = event.touches.item(0)?.clientX ?? null;
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const startX = touchStartX.current;
    const endX = event.changedTouches.item(0)?.clientX;
    touchStartX.current = null;

    if (startX === null || endX === undefined) {
      return;
    }

    const swipeDistance = startX - endX;
    if (Math.abs(swipeDistance) < 44) {
      return;
    }

    if (swipeDistance > 0) {
      showNextSlide();
    } else {
      showPreviousSlide();
    }
  }

  function continueTo(destination: '/register' | '/login') {
    try {
      window.localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    } catch {
      setStorageError(true);
      return;
    }

    onComplete();
    router.push(destination);
  }

  if (storageError) {
    return <StorageUnavailable onRetry={() => setStorageError(false)} />;
  }

  return (
    <main className="bg-dewem-ink relative isolate min-h-svh overflow-hidden text-white">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_68%_36%,rgba(0,180,216,0.18),transparent_42%),radial-gradient(ellipse_at_15%_95%,rgba(255,107,107,0.12),transparent_38%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />

      <div className="mx-auto flex min-h-svh w-full max-w-[90rem] flex-col px-5 py-5 sm:px-8 sm:py-7 lg:px-14">
        <header className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2.5">
            <span className="text-primary flex size-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.08] shadow-lg shadow-black/10">
              <Activity className="size-[18px]" />
            </span>
            <span className="text-[1.15rem] font-semibold tracking-[-0.04em]">
              dewem
            </span>
          </div>
          <div className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.18em] text-white/45 sm:text-xs">
            <span className="bg-primary size-1.5 rounded-full" />
            COACHING FOR REAL LIFE
          </div>
        </header>

        <div className="grid flex-1 items-center gap-2 py-4 sm:gap-8 sm:py-8 lg:grid-cols-[0.92fr_1.08fr] lg:gap-8 lg:py-2">
          <section className="order-2 mx-auto w-full max-w-xl lg:order-1 lg:mx-0">
            <div className="mb-4 flex items-center gap-2 sm:mb-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[10px] font-semibold tracking-[0.16em] text-white/65 sm:text-xs">
                <Sparkles className="text-primary size-3.5" />
                {slide.eyebrow}
              </span>
            </div>

            <div key={activeSlide}>
              <h1 className="max-w-[12ch] text-[2.65rem] font-semibold leading-[0.99] tracking-[-0.055em] sm:text-6xl lg:text-[5.25rem]">
                <span className="block">{slide.title}</span>
                <span
                  className={
                    activeSlide === 1
                      ? 'text-dewem-coral mt-1 block'
                      : 'text-primary mt-1 block'
                  }
                >
                  {slide.highlight}
                </span>
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-6 text-white/60 sm:mt-6 sm:text-lg sm:leading-8">
                {slide.description}
              </p>
            </div>

            <div
              className="mt-5 flex items-center gap-2 sm:mt-8"
              aria-label="Welcome steps"
            >
              {onboardingSlides.map((item, index) => (
                <button
                  key={item.eyebrow}
                  type="button"
                  onClick={() => setActiveSlide(index)}
                  aria-label={`Go to welcome step ${index + 1}`}
                  aria-current={activeSlide === index ? 'step' : undefined}
                  className={
                    activeSlide === index
                      ? 'bg-primary h-2 w-8 rounded-full transition-all'
                      : 'size-2 rounded-full bg-white/25 transition-colors hover:bg-white/50'
                  }
                />
              ))}
              <span className="ml-1.5 text-xs text-white/40">
                0{activeSlide + 1} <span className="px-1">/</span> 0
                {onboardingSlides.length}
              </span>
            </div>

            <div className="mt-5 flex flex-col gap-2.5 sm:mt-7 sm:flex-row sm:items-center">
              {isLastSlide ? (
                <>
                  <Button
                    type="button"
                    size="lg"
                    onClick={() => continueTo('/register')}
                    className="bg-primary text-dewem-ink hover:bg-primary/90 sm:h-13 h-12 rounded-xl px-6 font-semibold shadow-[0_12px_36px_-14px_rgba(0,180,216,0.8)]"
                  >
                    Start your journey
                    <ArrowRight />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={() => continueTo('/login')}
                    className="sm:h-13 h-12 rounded-xl border-white/15 bg-white/[0.04] px-5 text-white hover:bg-white/10 hover:text-white"
                  >
                    Sign in
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    type="button"
                    size="lg"
                    onClick={() =>
                      setActiveSlide((current) =>
                        Math.min(current + 1, onboardingSlides.length - 1),
                      )
                    }
                    className="bg-primary text-dewem-ink hover:bg-primary/90 sm:h-13 h-12 rounded-xl px-6 font-semibold shadow-[0_12px_36px_-14px_rgba(0,180,216,0.8)]"
                  >
                    {activeSlide === 0 ? 'Start your journey' : 'Keep going'}
                    <ArrowRight />
                  </Button>
                  {activeSlide > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="lg"
                      onClick={() =>
                        setActiveSlide((current) => Math.max(current - 1, 0))
                      }
                      className="h-12 rounded-xl px-4 text-white/65 hover:bg-white/10 hover:text-white"
                    >
                      <ArrowLeft />
                      Back
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="lg"
                    onClick={() => setActiveSlide(onboardingSlides.length - 1)}
                    className="h-12 rounded-xl px-4 text-white/50 hover:bg-white/10 hover:text-white sm:ml-auto"
                  >
                    Skip intro
                  </Button>
                </>
              )}
            </div>
            <p className="mt-3 text-[11px] leading-5 text-white/35 sm:mt-5 sm:text-xs">
              {isLastSlide
                ? 'Your welcome is saved when you choose how to continue.'
                : 'No pressure. No perfect starting point. Just you, moving forward.'}
            </p>
          </section>

          <section className="order-1 flex items-center justify-center lg:order-2">
            <OnboardingPhotoCarousel
              slide={activeSlide}
              onPrevious={showPreviousSlide}
              onNext={showNextSlide}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            />
          </section>
        </div>

        <footer className="flex items-center justify-between border-t border-white/10 pt-3 text-[10px] tracking-wide text-white/35 sm:pt-4 sm:text-xs">
          <span>SMALL STEPS. REAL STRENGTH.</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="bg-dewem-coral size-1.5 rounded-full" />
            HERE FOR YOUR NEXT CHAPTER
          </span>
        </footer>
      </div>
    </main>
  );
}

export function FirstVisitGate({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [state, setState] = useState<GateState>('checking');

  useEffect(() => {
    let active = true;

    void Promise.resolve().then(() => {
      if (active) {
        setState(getOnboardingState());
      }
    });

    return () => {
      active = false;
    };
  }, []);

  if (state === 'checking') {
    return (
      <main className="bg-background text-foreground flex min-h-svh items-center justify-center">
        <div className="bg-primary text-primary-foreground flex size-14 animate-pulse items-center justify-center rounded-2xl shadow-lg">
          <Activity className="size-7" aria-hidden="true" />
        </div>
        <span className="sr-only">Opening Dewem</span>
      </main>
    );
  }

  if (state === 'complete') {
    return children;
  }

  if (state === 'unavailable') {
    return (
      <StorageUnavailable onRetry={() => setState(getOnboardingState())} />
    );
  }

  return <WelcomeExperience onComplete={() => setState('complete')} />;
}
