'use client';

import Image from 'next/image';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { brand } from '@/lib/brand';
import { useI18n } from '@/lib/demo/session';
import { plans } from '@/lib/demo/platform';
import { localize } from '@/lib/i18n';
import { Panel } from '@/components/dewem/primitives';

export function HomeSections() {
  const { t, lang } = useI18n();

  const features = [
    {
      title: t.home.exerciseTitle,
      body: t.home.exerciseBody,
      href: '/exercises',
    },
    {
      title: t.home.coachingTitle,
      body: t.home.coachingBody,
      href: '/coaches',
    },
    {
      title: t.home.nutritionTitle,
      body: t.home.nutritionBody,
      href: '/register',
    },
    { title: t.home.aiTitle, body: t.home.aiBody, href: '/register' },
    {
      title: t.home.progressTitle,
      body: t.home.progressBody,
      href: '/register',
    },
  ];

  return (
    <>
      <section className="border-border border-b">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-2 md:px-6 md:py-20">
          <div className="grid gap-6">
            <p className="text-primary text-xs font-semibold uppercase tracking-widest">
              {brand.tagline[lang]}
            </p>
            <h1 className="text-balance text-4xl font-semibold tracking-tight md:text-5xl">
              {t.home.heroTitle}
            </h1>
            <p className="text-muted-foreground max-w-xl text-pretty text-lg leading-relaxed">
              {t.home.heroBody}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/register" className={buttonVariants({ size: 'lg' })}>
                {t.nav.register}
              </Link>
              <Link
                href="/login"
                className={buttonVariants({ variant: 'outline', size: 'lg' })}
              >
                {t.nav.login}
              </Link>
            </div>
          </div>
          <div className="border-border relative aspect-[4/3] overflow-hidden rounded-2xl border">
            <Image
              src="/images/hero-training.png"
              alt={t.home.heroImageAlt}
              fill
              priority
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 md:px-6">
        <h2 className="text-2xl font-semibold tracking-tight">
          {t.home.howTitle}
        </h2>
        <p className="text-muted-foreground mt-2 max-w-2xl">{t.home.howBody}</p>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {t.home.how.map((step, index) => (
            <li key={step.title}>
              <Panel className="h-full">
                <p className="text-primary text-sm font-medium">{index + 1}</p>
                <h3 className="mt-2 font-semibold">{step.title}</h3>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                  {step.body}
                </p>
              </Panel>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-border bg-card/40 border-t">
        <div className="mx-auto max-w-6xl px-4 py-14 md:px-6">
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <li key={feature.title}>
                <Link
                  href={feature.href}
                  className="border-border bg-card hover:border-primary/60 block h-full rounded-2xl border p-5 transition-colors"
                >
                  <h3 className="font-semibold">{feature.title}</h3>
                  <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                    {feature.body}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 md:px-6">
        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
              {t.home.plansTitle}
            </h2>
            <p className="text-muted-foreground mt-2">{t.home.plansBody}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {plans.map((plan) => (
                <li
                  key={plan.id}
                  className="border-border rounded-full border px-3 py-1 text-sm"
                >
                  {localize(plan.name, lang)}
                </li>
              ))}
            </ul>
            <Link
              href="/pricing"
              className="text-primary mt-4 inline-flex text-sm font-medium underline-offset-4 hover:underline"
            >
              {t.nav.pricing}
            </Link>
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
              {t.home.faqTitle}
            </h2>
            <div className="mt-4 grid gap-2">
              {t.home.faq.map((item) => (
                <details
                  key={item.q}
                  className="border-border bg-card group rounded-lg border px-4 py-3"
                >
                  <summary className="cursor-pointer text-sm font-medium">
                    {item.q}
                  </summary>
                  <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-border border-t">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-14 text-center md:px-6">
          <h2 className="text-balance text-3xl font-semibold tracking-tight">
            {t.home.ctaTitle}
          </h2>
          <p className="text-muted-foreground">{t.home.ctaBody}</p>
          <div className="flex justify-center">
            <Link href="/register" className={buttonVariants({ size: 'lg' })}>
              {t.nav.register}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
