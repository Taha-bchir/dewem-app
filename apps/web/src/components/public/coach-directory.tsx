'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  Badge,
  PageHeader,
  Panel,
  inputClassName,
} from '@/components/dewem/primitives';
import { buttonVariants } from '@/components/ui/button';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/lib/demo/session';
import { coaches } from '@/lib/demo/people';
import { localize } from '@/lib/i18n';

export function CoachDirectory() {
  const { t, lang } = useI18n();
  const [specialty, setSpecialty] = useState('');
  const [requestedId, setRequestedId] = useState<string | null>(null);

  const approved = useMemo(
    () => coaches.filter((coach) => coach.status === 'approved'),
    [],
  );
  const specialties = useMemo(
    () =>
      Array.from(
        new Set(
          approved.flatMap((coach) =>
            coach.specialties.map((item) => localize(item, lang)),
          ),
        ),
      ).sort(),
    [approved, lang],
  );
  const visible = specialty
    ? approved.filter((coach) =>
        coach.specialties.some((item) => localize(item, lang) === specialty),
      )
    : approved;

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 md:px-6">
      <PageHeader
        title={t.pages.coachesTitle}
        description={t.pages.coachesBody}
        actions={<Badge tone="neutral">{t.home.coachesBody}</Badge>}
      />

      <div className="grid max-w-sm gap-1.5">
        <label htmlFor="specialty" className="text-sm font-medium">
          {t.pages.filterSpecialty}
        </label>
        <select
          id="specialty"
          value={specialty}
          onChange={(event) => setSpecialty(event.target.value)}
          className={inputClassName}
        >
          <option value="">{t.common.all}</option>
          {specialties.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      <ul className="grid gap-4 md:grid-cols-2">
        {visible.map((coach) => (
          <li key={coach.id}>
            <Panel className="flex h-full flex-col gap-4">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="bg-muted grid size-12 place-items-center rounded-full text-sm font-semibold"
                >
                  {coach.initials}
                </span>
                <div>
                  <h2 className="font-semibold">{coach.name}</h2>
                  <p className="text-muted-foreground text-sm">
                    {t.pages.filterExperience}: {coach.experienceYears}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {coach.specialties.map((item) => (
                  <Badge key={item.en}>{localize(item, lang)}</Badge>
                ))}
              </div>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {localize(coach.bio, lang)}
              </p>
              <div className="mt-auto flex flex-wrap items-center gap-3">
                <Button
                  onClick={() => setRequestedId(coach.id)}
                  disabled={requestedId === coach.id}
                >
                  {t.pages.requestCoaching}
                </Button>
                {requestedId === coach.id && (
                  <p role="status" className="text-muted-foreground text-sm">
                    {t.pages.requestSent}
                  </p>
                )}
              </div>
            </Panel>
          </li>
        ))}
      </ul>

      <Panel title={t.pages.coachApply} description={t.pages.coachApplyBody}>
        <Link
          href="/register"
          className={buttonVariants({ variant: 'outline' })}
        >
          {t.nav.register}
        </Link>
      </Panel>
    </div>
  );
}
