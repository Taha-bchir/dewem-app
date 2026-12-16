'use client';

import Image from 'next/image';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { Panel } from '@/components/dewem/primitives';
import { useI18n } from '@/lib/demo/session';

export function AboutContent() {
  const { t } = useI18n();
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:px-6 md:py-20">
      <section className="grid items-center gap-10 md:grid-cols-2">
        <div className="grid gap-4">
          <h1 className="text-balance text-3xl font-semibold tracking-tight md:text-4xl">
            {t.pages.aboutTitle}
          </h1>
          <p className="text-muted-foreground text-pretty leading-relaxed">
            {t.pages.aboutBody}
          </p>
          <div>
            <Link href="/register" className={buttonVariants({ size: 'lg' })}>
              {t.nav.register}
            </Link>
          </div>
        </div>
        <div className="border-border relative aspect-[4/3] overflow-hidden rounded-2xl border">
          <Image
            src="/images/coaching-session.png"
            alt={t.pages.aboutImageAlt}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
      </section>
      <ul className="grid gap-4 md:grid-cols-3">
        {t.pages.aboutValues.map((value) => (
          <li key={value.title}>
            <Panel className="h-full">
              <h2 className="font-semibold">{value.title}</h2>
              <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                {value.body}
              </p>
            </Panel>
          </li>
        ))}
      </ul>
    </div>
  );
}
