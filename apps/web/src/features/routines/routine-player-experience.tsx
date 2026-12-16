'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Timer,
} from 'lucide-react';
import type { RoutineDetail } from '@dewem/validators';

import { DitherText } from '@/components/precision-motion';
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
  formatSecondsCompact,
  getPrescriptionItems,
} from '@/features/routines/routines-api';
import { ApiClientError } from '@/lib/api-request';

type StoredSessionState = {
  currentIndex: number;
  completedSetsByStep: Record<string, number[]>;
  isCompleted: boolean;
};

function readStoredSession(key: string): StoredSessionState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSessionState>;
    if (
      typeof parsed.currentIndex === 'number' &&
      parsed.completedSetsByStep &&
      typeof parsed.completedSetsByStep === 'object'
    ) {
      return {
        currentIndex: Math.max(0, parsed.currentIndex),
        completedSetsByStep: parsed.completedSetsByStep,
        isCompleted: Boolean(parsed.isCompleted),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function RoutinePlayerExperience({
  routineId,
}: Readonly<{ routineId: string }>) {
  const router = useRouter();
  const { clear } = useAccountRole();
  const storageKey = `dewem-routine-session:${routineId}`;

  const [routine, setRoutine] = useState<RoutineDetail | null>(null);
  const [notAvailable, setNotAvailable] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [completedSetsByStep, setCompletedSetsByStep] = useState<
    Record<string, number[]>
  >({});
  const [isCompleted, setIsCompleted] = useState(false);

  const [restRemaining, setRestRemaining] = useState<number | null>(null);
  const [isRestRunning, setIsRestRunning] = useState(false);
  const [statusAnnouncement, setStatusAnnouncement] = useState('');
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
        const orderedDetail: RoutineDetail = {
          ...detail,
          exercises: [...detail.exercises].sort(
            (a, b) => a.sortOrder - b.sortOrder,
          ),
        };
        setRoutine(orderedDetail);
        setNotAvailable(false);
        setErrorMessage(null);

        const saved = readStoredSession(storageKey);
        if (saved) {
          const clampedIndex = Math.min(
            saved.currentIndex,
            Math.max(0, orderedDetail.exercises.length - 1),
          );
          setCurrentIndex(clampedIndex);
          setCompletedSetsByStep(saved.completedSetsByStep);
          setIsCompleted(saved.isCompleted);
        }
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiClientError && error.status === 401) {
          clear();
          router.replace(
            `/login?redirectTo=${encodeURIComponent(`/train/routines/${routineId}/start`)}`,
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
            : 'Unable to start routine.',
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
  }, [clear, reloadNonce, routineId, router, storageKey]);

  function triggerReload() {
    setIsLoading(true);
    setErrorMessage(null);
    setNotAvailable(false);
    setReloadNonce((n) => n + 1);
  }

  useEffect(() => {
    if (!routine || typeof window === 'undefined') return;
    try {
      const payload: StoredSessionState = {
        currentIndex,
        completedSetsByStep,
        isCompleted,
      };
      window.sessionStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues.
    }
  }, [completedSetsByStep, currentIndex, isCompleted, routine, storageKey]);

  useEffect(() => {
    if (!isRestRunning || restRemaining === null || restRemaining <= 0) {
      return;
    }

    const timeout = window.setTimeout(() => {
      if (restRemaining <= 1) {
        setRestRemaining(0);
        setIsRestRunning(false);
        setStatusAnnouncement('Rest timer finished. Ready for next set.');
      } else {
        setRestRemaining(restRemaining - 1);
      }
    }, 1000);

    return () => window.clearTimeout(timeout);
  }, [isRestRunning, restRemaining]);

  const exercises = useMemo(
    () => routine?.exercises ?? [],
    [routine],
  );
  const activeExercise = exercises[currentIndex] ?? null;

  const totalCompletedSteps = useMemo(
    () =>
      exercises.filter((exercise) => {
        const expectedSets = exercise.sets ?? 1;
        const doneSets = completedSetsByStep[exercise.id]?.length ?? 0;
        return doneSets >= expectedSets;
      }).length,
    [completedSetsByStep, exercises],
  );

  function toggleSet(exerciseId: string, setNumber: number, restSeconds: number | null) {
    setCompletedSetsByStep((prev) => {
      const existing = prev[exerciseId] ?? [];
      const alreadyDone = existing.includes(setNumber);
      const next = alreadyDone
        ? existing.filter((item) => item !== setNumber)
        : [...existing, setNumber];

      if (!alreadyDone && restSeconds && restSeconds > 0) {
        setRestRemaining(restSeconds);
        setIsRestRunning(true);
        setStatusAnnouncement(
          `Set ${setNumber} completed. Rest timer started for ${formatSecondsCompact(restSeconds)}.`,
        );
      } else {
        setStatusAnnouncement(
          alreadyDone
            ? `Set ${setNumber} marked incomplete.`
            : `Set ${setNumber} completed.`,
        );
      }

      return { ...prev, [exerciseId]: next };
    });
  }

  function handleStepChange(nextIndex: number) {
    setIsRestRunning(false);
    setRestRemaining(null);
    setCurrentIndex(nextIndex);
  }

  function handleFinishRoutine() {
    setIsRestRunning(false);
    setRestRemaining(null);
    setIsCompleted(true);
    setStatusAnnouncement('Routine completed.');
  }

  function handleRestartRoutine() {
    setIsRestRunning(false);
    setRestRemaining(null);
    setCurrentIndex(0);
    setCompletedSetsByStep({});
    setIsCompleted(false);
    setStatusAnnouncement('Routine session restarted.');
  }

  return (
    <div className="space-y-6">
      <nav
        aria-label="Session navigation"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/train/routines/${routineId}`}>
              <ArrowLeft className="mr-1.5 size-3.5" aria-hidden="true" />
              Back to routine details
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/train">Routine library</Link>
          </Button>
        </div>
        {routine ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleRestartRoutine}
          >
            <RotateCcw className="mr-1.5 size-3.5" aria-hidden="true" />
            Restart session
          </Button>
        ) : null}
      </nav>

      <div className="sr-only" aria-live="polite">
        {statusAnnouncement}
      </div>

      {isLoading ? (
        <LoadingState label="Preparing routine session" />
      ) : notAvailable ? (
        <EmptyState
          icon={ShieldAlert}
          title="Routine cannot be started"
          description="Only published routines with available exercises can be started."
          action={
            <Button asChild variant="outline">
              <Link href="/train">Back to routine library</Link>
            </Button>
          }
        />
      ) : errorMessage ? (
        <ErrorState
          title="Could not start routine"
          description={errorMessage}
          onRetry={triggerReload}
          action={
            <Button asChild variant="outline">
              <Link href={`/train/routines/${routineId}`}>Back to details</Link>
            </Button>
          }
        />
      ) : routine && exercises.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="No exercises available to start"
          description="This routine currently has no published exercises."
          action={
            <Button asChild variant="outline">
              <Link href="/train">Back to routine library</Link>
            </Button>
          }
        />
      ) : routine && isCompleted ? (
        <section className="border-border bg-card space-y-6 border p-6 md:p-8">
          <div className="flex items-start gap-4">
            <div className="border-primary/40 bg-primary/10 text-primary flex size-12 shrink-0 items-center justify-center border">
              <CheckCircle2 className="size-6" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <p className="text-primary font-mono text-[10px] uppercase tracking-[0.18em]">
                Session Complete
              </p>
              <h1 className="font-serif text-3xl tracking-tight">
                <DitherText text={`${routine.title} finished`} />
              </h1>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Completed {totalCompletedSteps} of {exercises.length} ordered
                exercises in this session.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/train">Back to routine library</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/train/routines/${routine.id}`}>
                Review routine details
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleRestartRoutine}
            >
              Run again
            </Button>
          </div>
        </section>
      ) : routine && activeExercise ? (
        <>
          <section className="border-border bg-card space-y-4 border p-5 md:p-6">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-muted-foreground font-mono text-[10px] uppercase tracking-[0.16em]">
                  Active Session · {formatLevelLabel(routine.level)}
                </p>
                <h1 className="font-serif text-2xl tracking-tight md:text-3xl">
                  {routine.title}
                </h1>
              </div>
              <div className="text-right font-mono text-xs uppercase tracking-[0.14em]">
                <span className="text-primary">
                  Step {currentIndex + 1} of {exercises.length}
                </span>
                <p className="text-muted-foreground mt-0.5 text-[10px]">
                  {totalCompletedSteps}/{exercises.length} steps checked off
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="routine-progress" className="sr-only">
                Routine progress
              </label>
              <progress
                id="routine-progress"
                value={currentIndex + 1}
                max={exercises.length}
                className="accent-primary h-2 w-full overflow-hidden rounded-none"
              />
            </div>

            <ol className="flex flex-wrap gap-1.5">
              {exercises.map((step, index) => {
                const expectedSets = step.sets ?? 1;
                const doneSets = completedSetsByStep[step.id]?.length ?? 0;
                const isStepDone = doneSets >= expectedSets;
                const isCurrent = index === currentIndex;
                return (
                  <li key={step.id}>
                    <button
                      type="button"
                      onClick={() => handleStepChange(index)}
                      aria-current={isCurrent ? 'step' : undefined}
                      className={`min-h-9 border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors ${
                        isCurrent
                          ? 'border-primary bg-primary text-primary-foreground'
                          : isStepDone
                            ? 'border-primary/40 bg-primary/10 text-primary'
                            : 'border-border bg-background text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {String(index + 1).padStart(2, '0')}. {step.name}
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>

          <div className="grid gap-6 lg:grid-cols-12">
            <section
              aria-label="Current exercise details"
              className="border-border bg-card space-y-5 border p-6 lg:col-span-7"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="border-primary/40 bg-primary/10 text-primary border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em]">
                    Order #{activeExercise.sortOrder}
                  </span>
                  <span className="border-border bg-background text-muted-foreground border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em]">
                    {activeExercise.primaryMuscle}
                  </span>
                  <span className="border-border bg-background text-muted-foreground border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em]">
                    {activeExercise.equipment}
                  </span>
                </div>
                <h2 className="font-serif text-2xl tracking-tight md:text-3xl">
                  {activeExercise.name}
                </h2>
                {activeExercise.summary ? (
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {activeExercise.summary}
                  </p>
                ) : null}
              </div>

              <div className="border-border space-y-3 border-t pt-4">
                <p className="text-muted-foreground font-mono text-[10px] uppercase tracking-[0.16em]">
                  Prescription
                </p>
                {(() => {
                  const items = getPrescriptionItems(activeExercise);
                  return items.length > 0 ? (
                    <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                      {items.map((item) => (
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
                    <p className="border-border bg-background text-muted-foreground border p-3 text-xs">
                      No fixed set or timer prescription specified.
                    </p>
                  );
                })()}

                {activeExercise.prescriptionNotes ? (
                  <p className="border-border bg-background/60 border p-3 text-xs leading-relaxed">
                    <span className="text-muted-foreground mr-1.5 font-mono uppercase tracking-[0.14em]">
                      Target note:
                    </span>
                    {activeExercise.prescriptionNotes}
                  </p>
                ) : null}
              </div>

              <div className="border-border space-y-3 border-t pt-4">
                <p className="text-muted-foreground font-mono text-[10px] uppercase tracking-[0.16em]">
                  Instructions
                </p>
                {activeExercise.instructions.length > 0 ? (
                  <ol className="space-y-2">
                    {activeExercise.instructions.map((stepText, idx) => (
                      <li
                        key={`${activeExercise.id}-inst-${idx}`}
                        className="flex items-start gap-2.5 text-sm leading-relaxed"
                      >
                        <span className="border-border bg-background text-primary mt-0.5 inline-flex size-5 shrink-0 items-center justify-center border font-mono text-[10px]">
                          {idx + 1}
                        </span>
                        <span>{stepText}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="border-border bg-background text-muted-foreground border p-3 text-xs">
                    No step-by-step instructions available for this exercise.
                  </p>
                )}

                {activeExercise.safetyNotes ? (
                  <div className="border-primary/30 bg-primary/5 flex items-start gap-2.5 border p-3">
                    <AlertTriangle
                      className="text-primary mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      {activeExercise.safetyNotes}
                    </p>
                  </div>
                ) : null}
              </div>
            </section>

            <section
              aria-label="Set checklist and rest timer"
              className="border-border bg-card flex flex-col justify-between space-y-6 border p-6 lg:col-span-5"
            >
              <div className="space-y-6">
                <div className="space-y-3">
                  <p className="text-muted-foreground font-mono text-[10px] uppercase tracking-[0.16em]">
                    Track Sets
                  </p>
                  <div className="grid gap-2">
                    {Array.from(
                      { length: activeExercise.sets ?? 1 },
                      (_, idx) => idx + 1,
                    ).map((setNumber) => {
                      const done = (
                        completedSetsByStep[activeExercise.id] ?? []
                      ).includes(setNumber);
                      return (
                        <button
                          key={setNumber}
                          type="button"
                          aria-pressed={done}
                          onClick={() =>
                            toggleSet(
                              activeExercise.id,
                              setNumber,
                              activeExercise.restSeconds,
                            )
                          }
                          className={`flex min-h-11 items-center justify-between border px-4 py-2.5 text-left font-mono text-xs uppercase tracking-[0.12em] transition-colors ${
                            done
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-border bg-background hover:border-primary/40'
                          }`}
                        >
                          <span>
                            {activeExercise.sets
                              ? `Set ${setNumber}`
                              : 'Complete step'}
                            {activeExercise.reps
                              ? ` · ${activeExercise.reps} reps`
                              : activeExercise.durationSeconds
                                ? ` · ${formatSecondsCompact(activeExercise.durationSeconds)}`
                                : ''}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            {done ? (
                              <>
                                <Check className="size-4" aria-hidden="true" />
                                Done
                              </>
                            ) : (
                              'Mark done'
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {activeExercise.restSeconds && activeExercise.restSeconds > 0 ? (
                  <div className="border-border bg-background space-y-3 border p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em]">
                        <Timer className="text-primary size-3.5" aria-hidden="true" />
                        Rest Timer
                      </span>
                      <span className="font-mono text-lg font-semibold tabular-nums">
                        {formatSecondsCompact(
                          restRemaining ?? activeExercise.restSeconds,
                        )}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {isRestRunning ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setIsRestRunning(false)}
                        >
                          <Pause className="mr-1.5 size-3.5" aria-hidden="true" />
                          Pause
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            setRestRemaining((prev) =>
                              prev && prev > 0
                                ? prev
                                : activeExercise.restSeconds,
                            );
                            setIsRestRunning(true);
                          }}
                        >
                          <Play className="mr-1.5 size-3.5" aria-hidden="true" />
                          Start rest
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setIsRestRunning(false);
                          setRestRemaining(activeExercise.restSeconds);
                        }}
                      >
                        Reset
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="border-border flex flex-wrap items-center justify-between gap-2 border-t pt-4">
                <Button
                  type="button"
                  variant="outline"
                  disabled={currentIndex === 0}
                  onClick={() => handleStepChange(currentIndex - 1)}
                >
                  <ArrowLeft className="mr-1.5 size-3.5" aria-hidden="true" />
                  Previous
                </Button>

                {currentIndex < exercises.length - 1 ? (
                  <Button
                    type="button"
                    onClick={() => handleStepChange(currentIndex + 1)}
                  >
                    Next exercise
                    <ArrowRight className="ml-1.5 size-3.5" aria-hidden="true" />
                  </Button>
                ) : (
                  <Button type="button" onClick={handleFinishRoutine}>
                    <CheckCircle2 className="mr-1.5 size-4" aria-hidden="true" />
                    Finish routine
                  </Button>
                )}
              </div>
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}
