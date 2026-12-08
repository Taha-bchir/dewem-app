'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  CircleAlert,
  LoaderCircle,
  LockKeyhole,
  Mail,
  RotateCcw,
  Save,
  Sparkles,
  UserRound,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { getProfile, ProfileApiError, updateProfile } from './profile-api';
import type { Profile, ProfileUpdate } from './profile-api';

type ProfileForm = {
  displayName: string;
  preferredName: string;
};

type FieldErrors = Partial<Record<keyof ProfileForm, string>>;
type Feedback = { kind: 'success' | 'error'; message: string };

function toForm(profile: Profile): ProfileForm {
  return {
    displayName: profile.displayName,
    preferredName: profile.preferredName ?? '',
  };
}

function initialsFor(name: string) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return initials || 'DW';
}

function validateForm(form: ProfileForm): FieldErrors {
  const errors: FieldErrors = {};
  const displayName = form.displayName.trim();
  const preferredName = form.preferredName.trim();

  if (!displayName) {
    errors.displayName = 'Enter a display name to continue.';
  } else if (displayName.length > 80) {
    errors.displayName = 'Display name must be 80 characters or fewer.';
  } else if (/[\u0000-\u001f\u007f]/.test(displayName)) {
    errors.displayName = 'Display name contains unsupported characters.';
  }

  if (preferredName.length > 60) {
    errors.preferredName = 'Preferred name must be 60 characters or fewer.';
  } else if (/[\u0000-\u001f\u007f]/.test(preferredName)) {
    errors.preferredName = 'Preferred name contains unsupported characters.';
  }

  return errors;
}

function getErrorMessage(error: unknown) {
  if (error instanceof ProfileApiError) {
    return error.message;
  }

  return 'Something went wrong while loading your profile. Please try again.';
}

function FieldMessage({ id, children }: { id: string; children: string }) {
  return (
    <p id={id} className="text-destructive mt-1.5 text-sm" role="alert">
      {children}
    </p>
  );
}

export function ProfileExperience() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [form, setForm] = useState<ProfileForm>({
    displayName: '',
    preferredName: '',
  });
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [loadError, setLoadError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoadState('loading');
    setLoadError('');

    try {
      const savedProfile = await getProfile();
      setProfile(savedProfile);
      setForm(toForm(savedProfile));
      setFieldErrors({});
      setFeedback(null);
      setLoadState('ready');
    } catch (error) {
      setLoadError(getErrorMessage(error));
      setLoadState('error');
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialProfile() {
      try {
        const savedProfile = await getProfile();
        if (cancelled) {
          return;
        }
        setProfile(savedProfile);
        setForm(toForm(savedProfile));
        setLoadState('ready');
      } catch (error) {
        if (cancelled) {
          return;
        }
        setLoadError(getErrorMessage(error));
        setLoadState('error');
      }
    }

    void loadInitialProfile();
    return () => {
      cancelled = true;
    };
  }, []);

  const isDirty =
    profile !== null &&
    (form.displayName.trim() !== profile.displayName ||
      form.preferredName.trim() !== (profile.preferredName ?? ''));

  function updateField(field: keyof ProfileForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setFeedback(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validateForm(form);
    setFieldErrors(errors);
    setFeedback(null);

    if (Object.keys(errors).length > 0) {
      return;
    }

    const update: ProfileUpdate = {
      displayName: form.displayName.trim(),
      preferredName: form.preferredName.trim() || null,
    };

    setIsSaving(true);
    try {
      const savedProfile = await updateProfile(update);
      setProfile(savedProfile);
      setForm(toForm(savedProfile));
      setFeedback({
        kind: 'success',
        message: 'Your profile has been updated.',
      });
    } catch (error) {
      setFeedback({ kind: 'error', message: getErrorMessage(error) });
    } finally {
      setIsSaving(false);
    }
  }

  function discardChanges() {
    if (profile) {
      setForm(toForm(profile));
      setFieldErrors({});
      setFeedback(null);
    }
  }

  const profileName = profile?.displayName || 'Your profile';

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-7 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <p className="text-primary text-sm font-semibold tracking-wide">
            YOUR ACCOUNT
          </p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Your profile
          </h1>
          <p className="text-muted-foreground max-w-2xl text-sm leading-6 sm:text-base">
            Keep your details current so your coaching experience feels like
            yours.
          </p>
        </div>
        <div className="bg-card text-muted-foreground inline-flex w-fit items-center gap-2 rounded-full border px-3 py-2 text-sm">
          <LockKeyhole className="text-primary size-4" aria-hidden="true" />
          <span>Account basics</span>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(17rem,0.8fr)]">
        <section className="min-w-0 space-y-5">
          <div className="bg-card overflow-hidden rounded-2xl border shadow-sm">
            <div className="from-accent via-card to-dewem-coral/10 flex flex-col gap-5 bg-gradient-to-br p-5 sm:flex-row sm:items-center sm:p-7">
              <div className="bg-primary/10 text-primary ring-background flex size-16 shrink-0 items-center justify-center rounded-2xl text-xl font-semibold ring-4">
                {profile ? (
                  initialsFor(profileName)
                ) : (
                  <UserRound className="size-7" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-muted-foreground text-xs font-semibold uppercase tracking-[0.16em]">
                  Dewem account
                </p>
                <h2 className="mt-1 truncate text-xl font-semibold">
                  {profile ? profileName : 'Your account profile'}
                </h2>
                <p className="text-muted-foreground mt-1 truncate text-sm">
                  {profile?.email ?? 'Your account details, in one place'}
                </p>
              </div>
              <div className="bg-card/80 text-muted-foreground inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium">
                <span className="bg-dewem-teal size-2 rounded-full" />
                Personal profile
              </div>
            </div>

            <div className="p-5 sm:p-7">
              <div className="mb-6 flex flex-col gap-1">
                <h2 className="text-lg font-semibold">Personal details</h2>
                <p className="text-muted-foreground text-sm leading-6">
                  Choose the name you want to use in your Dewem experience.
                </p>
              </div>

              {loadState === 'loading' && (
                <div className="space-y-5" aria-label="Loading profile">
                  <Skeleton className="h-5 w-28" />
                  <Skeleton className="h-11 w-full" />
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-11 w-full" />
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-11 w-full" />
                </div>
              )}

              {loadState === 'error' && (
                <div
                  className="border-destructive/25 bg-destructive/5 flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between"
                  role="alert"
                >
                  <div className="flex items-start gap-3">
                    <CircleAlert
                      className="text-destructive mt-0.5 size-5 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-medium">
                        We couldn&apos;t load your profile
                      </p>
                      <p className="text-muted-foreground mt-1 text-sm leading-5">
                        {loadError}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void loadProfile()}
                    className="shrink-0"
                  >
                    Try again
                  </Button>
                </div>
              )}

              {loadState === 'ready' && profile && (
                <form className="space-y-5" onSubmit={handleSubmit} noValidate>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                      <label
                        htmlFor="display-name"
                        className="text-sm font-medium"
                      >
                        Display name <span className="text-primary">*</span>
                      </label>
                      <Input
                        id="display-name"
                        autoComplete="name"
                        value={form.displayName}
                        onChange={(event) =>
                          updateField('displayName', event.target.value)
                        }
                        maxLength={80}
                        aria-invalid={Boolean(fieldErrors.displayName)}
                        aria-describedby={
                          fieldErrors.displayName
                            ? 'display-name-error'
                            : 'display-name-help'
                        }
                      />
                      {fieldErrors.displayName ? (
                        <FieldMessage id="display-name-error">
                          {fieldErrors.displayName}
                        </FieldMessage>
                      ) : (
                        <p
                          id="display-name-help"
                          className="text-muted-foreground text-xs leading-5"
                        >
                          This is the name shown on your profile.
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor="preferred-name"
                        className="text-sm font-medium"
                      >
                        Preferred name{' '}
                        <span className="text-muted-foreground font-normal">
                          (optional)
                        </span>
                      </label>
                      <Input
                        id="preferred-name"
                        autoComplete="nickname"
                        value={form.preferredName}
                        onChange={(event) =>
                          updateField('preferredName', event.target.value)
                        }
                        maxLength={60}
                        aria-invalid={Boolean(fieldErrors.preferredName)}
                        aria-describedby={
                          fieldErrors.preferredName
                            ? 'preferred-name-error'
                            : 'preferred-name-help'
                        }
                      />
                      {fieldErrors.preferredName ? (
                        <FieldMessage id="preferred-name-error">
                          {fieldErrors.preferredName}
                        </FieldMessage>
                      ) : (
                        <p
                          id="preferred-name-help"
                          className="text-muted-foreground text-xs leading-5"
                        >
                          Leave blank if you use your display name.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="account-email"
                      className="text-sm font-medium"
                    >
                      Account email
                    </label>
                    <div className="relative">
                      <Mail
                        className="text-muted-foreground pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2"
                        aria-hidden="true"
                      />
                      <Input
                        id="account-email"
                        type="email"
                        value={profile.email}
                        readOnly
                        className="bg-muted/50 pl-10"
                        aria-describedby="account-email-help"
                      />
                    </div>
                    <p
                      id="account-email-help"
                      className="text-muted-foreground text-xs leading-5"
                    >
                      Managed through your sign-in account.
                    </p>
                  </div>

                  {feedback && (
                    <div
                      className={
                        feedback.kind === 'success'
                          ? 'bg-accent text-accent-foreground flex items-start gap-2.5 rounded-lg px-3.5 py-3 text-sm'
                          : 'border-destructive/25 bg-destructive/5 text-destructive flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm'
                      }
                      role={feedback.kind === 'error' ? 'alert' : 'status'}
                    >
                      {feedback.kind === 'success' ? (
                        <Check
                          className="text-dewem-teal mt-0.5 size-4 shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <CircleAlert
                          className="mt-0.5 size-4 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span>{feedback.message}</span>
                    </div>
                  )}

                  <div className="border-border flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-muted-foreground text-xs">
                      {isDirty
                        ? 'You have unsaved changes.'
                        : 'Your profile is up to date.'}
                    </p>
                    <div className="flex flex-col-reverse gap-2 sm:flex-row">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={discardChanges}
                        disabled={!isDirty || isSaving}
                      >
                        <RotateCcw aria-hidden="true" />
                        Discard
                      </Button>
                      <Button type="submit" disabled={!isDirty || isSaving}>
                        {isSaving ? (
                          <LoaderCircle
                            className="animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Save aria-hidden="true" />
                        )}
                        {isSaving ? 'Saving…' : 'Save changes'}
                      </Button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>

        <aside className="flex flex-col gap-5">
          <section className="bg-card rounded-2xl border p-5 shadow-sm sm:p-6">
            <div className="bg-accent text-primary mb-4 flex size-10 items-center justify-center rounded-xl">
              <Sparkles className="size-5" aria-hidden="true" />
            </div>
            <h2 className="font-semibold">Made for your coaching journey</h2>
            <p className="text-muted-foreground mt-2 text-sm leading-6">
              A clear, current profile helps keep your Dewem experience
              personal. You can update these details whenever they change.
            </p>
            <div className="text-muted-foreground mt-5 flex items-center gap-2 border-t pt-4 text-xs">
              <Check className="text-dewem-teal size-4" aria-hidden="true" />
              <span>Simple details. Your terms.</span>
            </div>
          </section>

          <section className="bg-card rounded-2xl border p-5 shadow-sm sm:p-6">
            <div className="flex items-start gap-3">
              <div className="bg-secondary flex size-9 shrink-0 items-center justify-center rounded-lg">
                <LockKeyhole
                  className="text-muted-foreground size-4"
                  aria-hidden="true"
                />
              </div>
              <div>
                <h2 className="font-semibold">Just the essentials</h2>
                <p className="text-muted-foreground mt-1.5 text-sm leading-6">
                  This page is for basic account details. Coaching preferences,
                  progress, and health information belong in their dedicated
                  areas.
                </p>
              </div>
            </div>
            <div className="text-primary mt-5 inline-flex items-center gap-1.5 text-xs font-medium">
              Your profile, your pace
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}
