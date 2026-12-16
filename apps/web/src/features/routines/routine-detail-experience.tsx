'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  Dumbbell,
  ListChecks,
  Play,
  ShieldAlert,
} from 'lucide-react';
import type { RoutineDetail } from '@dewem/validators';

import { DitherText, ScrollReveal } from '@/components/precision-motion';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/state-feedback';
import { Button } from '@/components/ui/button';
import { useAccountRole } from '@/features/authorization/account-role-provider';
import {
  fetchPublishedRoutineDetail,
  formatLevelLabel,
  getPrescriptionItems,
} from '@/features/routines/routines-api';
import { ApiClientError } from '@/lib/api-request';

export function RoutineDetailExperience({
  routineId,
}: Readonly<{ routineId: string }>) {
  const router = useRouter();
  const { clear } = useAccountRole();

  const [routine, setRoutine] = useState<RoutineDetail | null>(null);
  const [notAvailable, setNotAvailable] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchPublishedRoutineDetail(routineId)
      .then((detail) => {
        if (cancelled) return;
        if (!detail || detail.status !== 'published') {
          setRoutine(null);
          setNotAvailable(true);
          return;
        }
        setRoutine({
          ...detail,
          exercises: [...detail.exercises].sort(
            (a, b) => a.sortOrder - b.sortOrder,
          ),
        });
        setNotAvailable(false);
        setErrorMessage(null);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiClientError && error.status === 401) {
          clear();
          router.replace(
            `/login?redirectTo=${encodeURIComponent(`/train/routines/${routineId}`)}`,
          );
          return;
        }
        if (
          error instanceof ApiClientError &&
          (error.status === 404 || error.status === 422)
        ) {
          setRoutine(null);
          setNotAvailable(true);
          return;
        }
        setErrorMessage(
          error instanceof ApiClientError
            ? error.message
            : 'Unable to load routine details.',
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
  }, [clear, reloadNonce, routineId, router]);

  function triggerReload() {
    setIsLoading(true);
    setErrorMessage(null);
    setNotAvailable(false);
    setReloadNonce((n) => n + 1);
  }

  return (
    <div className="space-y-8">
      <nav aria-label="Routine navigation" className="flex flex-wrap items-center gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href="/train">
            <ArrowLeft className="mr-1.5 size-3.5" aria-hidden="true" />
            Back to routine library
          </Link>
        </Button>
      </nav>

      {isLoading ? (
        <LoadingState label="Loading routine details" />
      ) : notAvailable ? (
        <EmptyState
          icon={ShieldAlert}
          title="Routine unavailable"
          description="This routine either does not exist or is not published for members."
          action={
            <Button asChild variant="outline">
              <Link href="/train">Return to routine library</Link>
            </Button>
          }
        />
      ) : errorMessage ? (
        <ErrorState
          title="Could not load routine details"
          description={errorMessage}
          onRetry={triggerReload}
          action={
            <Button asChild variant="outline">
              <Link href="/train">Back to library</Link>
            </Button>
          }
        />
      ) : routine ? (
        <>
          <ScrollReveal>
            <section className="border-border bg-card relative overflow-hidden border p-6 md:p-8">
              <div className="bg-primary/10 pointer-events-none absolute -top-24 -right-24 size-64 rounded-full blur-3xl" />
              <div className="relative flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                <div className="max-w-2xl space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="border-border bg-background text-primary border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em]">
                      {formatLevelLabel(routine.level)}
                    </span>
                    {routine.focusArea ? (
                      <span className="border-border bg-background text-muted-foreground border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em]">
                        {routine.focusArea}
                      </span>
                    ) : null}
                    {routine.goal ? (
                      <span className="text-muted-foreground font-mono text-[10px] uppercase tracking-[0.16em]">
                        {routine.goal}
                      </span>
                    ) : null}
                  </div>

                  <h1 className="font-serif text-3xl tracking-tight md:text-4xl">
                    <DitherText text={routine.title} />
                  </h1>

                  {routine.summary ? (
                    <p className="text-muted-foreground text-sm leading-relaxed md:text-base">
                      {routine.summary}
                    </p>
                  ) : null}

                  <div className="text-muted-foreground flex flex-wrap gap-4 pt-1 font-mono text-[11px] uppercase tracking-[0.14em]">
                    <span className="inline-flex items-center gap-1.5">
                      <ListChecks
                        className="text-primary size-3.5"
                        aria-hidden="true"
                      />
                      {routine.exercises.length}{' '}
                      {routine.exercises.length === 1
                        ? 'exercise in order'
                        : 'exercises in order'}
                    </span>
                    {routine.estimatedMinutes !== null ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Clock
                          className="text-primary size-3.5"
                          aria-hidden="true"
                        />
                        {routine.estimatedMinutes} min estimated
                      </span>
                    ) : null}
                  </div>

                  {routine.equipmentRequired.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-muted-foreground mr-1 font-mono text-[10px] uppercase tracking-[0.14em]">
                        Equipment:
                      </span>
                      {routine.equipmentRequired.map((equipment) => (
                        <span
                          key={equipment}
                          className="border-border bg-background text-muted-foreground border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em]"
                        >
                          {equipment}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row lg:flex-col">
                  {routine.exercises.length > 0 ? (
                    <Button asChild size="lg">
                      <Link href={`/train/routines/${routine.id}/start`}>
                        <Play className="mr-2 size-4" aria-hidden="true" />
                        Start routine
                      </Link>
                    </Button>
                  ) : (
                    <Button type="button" size="lg" disabled>
                      <Play className="mr-2 size-4" aria-hidden="true" />
                      Start routine
                    </Button>
                  )}
                  <Button asChild variant="outline">
                    <Link href="/train">
                      <ArrowLeft className="mr-1.5 size-3.5" aria-hidden="true" />
                      Back to library
                    </Link>
                  </Button>
                </div>
              </div>

              {routine.coachNote ? (
                <div className="border-border bg-background/70 mt-6 border p-4">
                  <p className="text-muted-foreground font-mono text-[10px] uppercase tracking-[0.16em]">
                    Coach Overview
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed">
                    {routine.coachNote}
                  </p>
                </div>
              ) : null}
            </section>
          </ScrollReveal>

          <section aria-label="Ordered exercises" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-2xl tracking-tight">
                Exercises in intended order
              </h2>
              <span className="text-muted-foreground font-mono text-[11px] uppercase tracking-[0.14em]">
                Steps 1 – {routine.exercises.length}
              </span>
            </div>

            {routine.exercises.length === 0 ? (
              <EmptyState
                icon={Dumbbell}
                title="No published exercises in this routine"
                description="Exercises for this routine are not available right now."
                action={
                  <Button asChild variant="outline">
                    <Link href="/train">Back to routine library</Link>
                  </Button>
                }
              />
            ) : (
              <ol className="space-y-4">
                {routine.exercises.map((exercise, index) => {
                  const prescriptionItems = getPrescriptionItems(exercise);
                  return (
                    <li
                      key={exercise.id}
                      className="border-border bg-card border p-5 md:p-6"
                    >
                      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="border-primary/40 bg-primary/10 text-primary border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.18em]">
                              Step {String(index + 1).padStart(2, '0')} · Order #
                              {exercise.sortOrder}
                            </span>
                            <span className="border-border bg-background text-muted-foreground border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em]">
                              {exercise.primaryMuscle}
                            </span>
                            <span className="border-border bg-background text-muted-foreground border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em]">
                              {exercise.equipment}
                            </span>
                            <span className="text-muted-foreground font-mono text-[10px] uppercase tracking-[0.14em]">
                              {formatLevelLabel(exercise.difficulty)}
                            </span>
                          </div>

                          <h3 className="font-serif text-xl tracking-tight md:text-2xl">
                            {exercise.name}
                          </h3>

                          {exercise.summary ? (
                            <p className="text-muted-foreground text-sm leading-relaxed">
                              {exercise.summary}
                            </p>
                          ) : null}

                          {exercise.secondaryMuscles.length > 0 ? (
                            <p className="text-muted-foreground font-mono text-[11px]">
                              Secondary:{' '}
                              {exercise.secondaryMuscles.join(', ')}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div className="border-border mt-5 grid gap-5 border-t pt-5 lg:grid-cols-12">
                        <div className="space-y-3 lg:col-span-5">
                          <p className="text-muted-foreground font-mono text-[10px] uppercase tracking-[0.16em]">
                            Prescription details
                          </p>
                          {prescriptionItems.length > 0 ? (
                            <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2">
                              {prescriptionItems.map((item) => (
                                <div
                                  key={item.label}
                                  className="border-border bg-background border px-3 py-2"
                                >
                                  <dt className="text-muted-foreground font-mono text-[10px] uppercase tracking-[0.14em]">
                                    {item.label}
                                  </dt>
                                  <dd className="mt-0.5 font-mono text-sm font-medium">
                                    {item.value}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          ) : (
                            <p className="border-border bg-background text-muted-foreground border p-3 text-xs leading-relaxed">
                              No fixed sets or timer prescribed for this step.
                            </p>
                          )}

                          {exercise.prescriptionNotes ? (
                            <div className="border-border bg-background/60 border p-3">
                              <p className="text-muted-foreground font-mono text-[10px] uppercase tracking-[0.14em]">
                                Prescription cue
                              </p>
                              <p className="mt-1 text-xs leading-relaxed">
                                {exercise.prescriptionNotes}
                              </p>
                            </div>
                          ) : null}
                        </div>

                        <div className="space-y-3 lg:col-span-7">
                          <p className="text-muted-foreground font-mono text-[10px] uppercase tracking-[0.16em]">
                            Instructions
                          </p>
                          {exercise.instructions.length > 0 ? (
                            <ol className="space-y-2">
                              {exercise.instructions.map(
                                (instruction, stepIdx) => (
                                  <li
                                    key={`${exercise.id}-step-${stepIdx}`}
                                    className="flex items-start gap-2.5 text-sm leading-relaxed"
                                  >
                                    <span className="border-border bg-background text-primary mt-0.5 inline-flex size-5 shrink-0 items-center justify-center border font-mono text-[10px]">
                                      {stepIdx + 1}
                                    </span>
                                    <span>{instruction}</span>
                                  </li>
                                ),
                              )}
                            </ol>
                          ) : (
                            <p className="border-border bg-background text-muted-foreground border p-3 text-xs leading-relaxed">
                              No step-by-step instructions available for this
                              exercise yet.
                            </p>
                          )}

                          {exercise.safetyNotes ? (
                            <div className="border-primary/30 bg-primary/5 flex items-start gap-2.5 border p-3">
                              <AlertTriangle
                                className="text-primary mt-0.5 size-4 shrink-0"
                                aria-hidden="true"
                              />
                              <div className="space-y-0.5">
                                <p className="font-mono text-[10px] uppercase tracking-[0.14em]">
                                  Safety & form note
                                </p>
                                <p className="text-muted-foreground text-xs leading-relaxed">
                                  {exercise.safetyNotes}
                                </p>
                              </div>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
