'use client';

import { useEffect, useState, type ChangeEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Clock,
  Dumbbell,
  ListChecks,
  Play,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  difficultyLevelValues,
  type DifficultyLevel,
  type RoutineSummary,
} from '@dewem/validators';

import { DitherText, ScrollReveal } from '@/components/precision-motion';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/state-feedback';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAccountRole } from '@/features/authorization/account-role-provider';
import {
  fetchPublishedRoutines,
  formatLevelLabel,
} from '@/features/routines/routines-api';
import { ApiClientError } from '@/lib/api-request';

export function RoutineLibraryExperience() {
  const router = useRouter();
  const { clear } = useAccountRole();

  const [routines, setRoutines] = useState<RoutineSummary[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<DifficultyLevel | 'all'>(
    'all',
  );
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchPublishedRoutines({
      level: selectedLevel === 'all' ? undefined : selectedLevel,
      q: submittedQuery || undefined,
    })
      .then((items) => {
        if (cancelled) return;
        setRoutines(items.filter((routine) => routine.status === 'published'));
        setErrorMessage(null);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiClientError && error.status === 401) {
          clear();
          router.replace('/login?redirectTo=%2Ftrain');
          return;
        }
        setErrorMessage(
          error instanceof ApiClientError
            ? error.message
            : 'Unable to load the published routine library.',
        );
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [clear, reloadNonce, router, selectedLevel, submittedQuery]);

  const hasFilters = selectedLevel !== 'all' || submittedQuery.length > 0;

  function triggerReload() {
    setIsLoading(true);
    setErrorMessage(null);
    setReloadNonce((n) => n + 1);
  }

  function handleSelectLevel(level: DifficultyLevel | 'all') {
    setIsLoading(true);
    setErrorMessage(null);
    setSelectedLevel(level);
  }

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    setSubmittedQuery(searchTerm.trim());
  }

  function clearFilters() {
    setIsLoading(true);
    setErrorMessage(null);
    setSearchTerm('');
    setSubmittedQuery('');
    setSelectedLevel('all');
  }

  return (
    <div className="space-y-8">
      <ScrollReveal>
        <section className="border-border bg-card relative overflow-hidden border p-6 md:p-8">
          <div className="bg-primary/10 pointer-events-none absolute -top-24 -right-24 size-64 rounded-full blur-3xl" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="border-border bg-background text-primary inline-flex items-center gap-2 border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em]">
                  <span className="bg-primary size-1.5 rounded-full" />
                  Published Library
                </span>
                <span className="text-muted-foreground font-mono text-[10px] uppercase tracking-[0.18em]">
                  Ordered Exercise Prescriptions
                </span>
              </div>
              <h1 className="font-serif text-3xl tracking-tight md:text-4xl">
                <DitherText text="Routine Library" />
              </h1>
              <p className="text-muted-foreground text-sm leading-relaxed md:text-base">
                Browse published training routines built with strict exercise
                sequencing, form cues, and prescription targets. Open any
                routine to review every step before you start.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[0.14em]">
              <span className="border-border bg-background text-muted-foreground inline-flex items-center gap-2 border px-3 py-2">
                <Sparkles className="text-primary size-3.5" aria-hidden="true" />
                Only published routines shown
              </span>
            </div>
          </div>
        </section>
      </ScrollReveal>

      <ScrollReveal delayMs={50}>
        <section
          aria-label="Filter published routines"
          className="border-border bg-card space-y-4 border p-5"
        >
          <search>
            <form
              onSubmit={handleSearchSubmit}
              className="flex flex-col gap-3 md:flex-row md:items-end"
            >
              <div className="flex-1 space-y-1.5">
                <label
                  htmlFor="routine-search"
                  className="text-muted-foreground block font-mono text-[10px] uppercase tracking-[0.16em]"
                >
                  Search routines
                </label>
                <div className="relative">
                  <Search
                    className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <Input
                    id="routine-search"
                    type="search"
                    value={searchTerm}
                    onChange={(event: ChangeEvent<HTMLInputElement>) =>
                      setSearchTerm(event.target.value)
                    }
                    placeholder="Search by title, focus area, or goal..."
                    className="pl-9"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="submit">Search</Button>
                {hasFilters ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={clearFilters}
                  >
                    Clear filters
                  </Button>
                ) : null}
              </div>
            </form>
          </search>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-muted-foreground mr-1 font-mono text-[10px] uppercase tracking-[0.16em]">
              Level:
            </span>
            <Button
              type="button"
              size="sm"
              variant={selectedLevel === 'all' ? 'default' : 'outline'}
              aria-pressed={selectedLevel === 'all'}
              onClick={() => handleSelectLevel('all')}
            >
              All levels
            </Button>
            {difficultyLevelValues.map((level) => (
              <Button
                key={level}
                type="button"
                size="sm"
                variant={selectedLevel === level ? 'default' : 'outline'}
                aria-pressed={selectedLevel === level}
                onClick={() => handleSelectLevel(level)}
              >
                {formatLevelLabel(level)}
              </Button>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {isLoading ? (
        <LoadingState label="Loading published routines" />
      ) : errorMessage ? (
        <ErrorState
          title="Could not load routines"
          description={errorMessage}
          onRetry={triggerReload}
        />
      ) : routines.length === 0 ? (
        <EmptyState
          icon={Dumbbell}
          title={
            hasFilters
              ? 'No published routines match these filters'
              : 'No published routines available yet'
          }
          description={
            hasFilters
              ? 'Try clearing your search terms or selecting another difficulty level.'
              : 'Published routines will appear here once coaching templates are published.'
          }
          action={
            hasFilters ? (
              <Button type="button" variant="outline" onClick={clearFilters}>
                Reset filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <section aria-label="Published routine results" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-xs uppercase tracking-[0.18em]">
              Published Routines ({routines.length})
            </h2>
          </div>

          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {routines.map((routine) => (
              <li
                key={routine.id}
                className="border-border bg-card hover:border-primary/40 flex flex-col justify-between border p-5 transition-colors"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="border-border bg-background text-primary border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em]">
                      {formatLevelLabel(routine.level)}
                    </span>
                    {routine.focusArea ? (
                      <span className="text-muted-foreground font-mono text-[10px] uppercase tracking-[0.16em]">
                        {routine.focusArea}
                      </span>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-serif text-xl tracking-tight">
                      <Link
                        href={`/train/routines/${routine.id}`}
                        className="hover:text-primary focus-visible:outline-primary underline-offset-4 hover:underline"
                      >
                        {routine.title}
                      </Link>
                    </h3>
                    {routine.summary ? (
                      <p className="text-muted-foreground text-sm leading-relaxed">
                        {routine.summary}
                      </p>
                    ) : null}
                  </div>

                  <div className="text-muted-foreground flex flex-wrap gap-3 font-mono text-[11px] uppercase tracking-[0.12em]">
                    <span className="inline-flex items-center gap-1.5">
                      <ListChecks
                        className="text-primary size-3.5"
                        aria-hidden="true"
                      />
                      {routine.exerciseCount}{' '}
                      {routine.exerciseCount === 1 ? 'exercise' : 'exercises'}
                    </span>
                    {routine.estimatedMinutes !== null ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Clock
                          className="text-primary size-3.5"
                          aria-hidden="true"
                        />
                        {routine.estimatedMinutes} min
                      </span>
                    ) : null}
                  </div>

                  {routine.equipmentRequired.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {routine.equipmentRequired.map((item) => (
                        <span
                          key={item}
                          className="border-border bg-background text-muted-foreground border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em]"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="border-border mt-6 flex flex-wrap items-center gap-2 border-t pt-4">
                  <Button asChild variant="outline" className="flex-1">
                    <Link href={`/train/routines/${routine.id}`}>
                      View details
                      <ArrowRight className="ml-1.5 size-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button asChild className="flex-1">
                    <Link href={`/train/routines/${routine.id}/start`}>
                      <Play className="mr-1.5 size-3.5" aria-hidden="true" />
                      Start routine
                    </Link>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
