'use client';

import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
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
import { DISPLAY_NAME_MAX_LENGTH, displayNameSchema } from '@dewem/validators';

import { DitherText } from '@/components/precision-motion';
import { ErrorState, LoadingState } from '@/components/state-feedback';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ApiClientError, getFieldErrorMap } from '@/lib/api-request';
import {
  getRoleLabel,
  useAccountRole,
} from '@/features/authorization/account-role-provider';
import {
  getProfile,
  updateProfile,
  type Profile,
  type UpdateProfileInput,
} from './profile-api';

type ProfileForm = {
  displayName: string;
};

type FieldErrors = Partial<Record<keyof ProfileForm, string>>;
type Feedback = { kind: 'success' | 'error'; message: string };

function toForm(profile: Profile): ProfileForm {
  return {
    displayName: profile.displayName ?? '',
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
  const trimmed = form.displayName.trim();
  if (!trimmed) {
    // Clearing display name (`null`) is supported by `PATCH /v1/me/profile`.
    return {};
  }

  const parsed = displayNameSchema.safeParse(trimmed);
  if (!parsed.success) {
    return {
      displayName:
        parsed.error.issues[0]?.message ??
        `Use ${DISPLAY_NAME_MAX_LENGTH} characters or fewer.`,
    };
  }

  return {};
}

function getErrorMessage(error: unknown) {
  if (error instanceof ApiClientError) {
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
  const router = useRouter();
  const { session, clear, refresh } = useAccountRole();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [form, setForm] = useState<ProfileForm>({ displayName: '' });
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [loadError, setLoadError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleUnauthorized = useCallback(
    (error: unknown) => {
      if (error instanceof ApiClientError && error.status === 401) {
        clear();
        router.replace('/login?redirectTo=%2Fprofile');
        return true;
      }
      return false;
    },
    [clear, router],
  );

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
      if (handleUnauthorized(error)) {
        return;
      }
      setLoadError(getErrorMessage(error));
      setLoadState('error');
    }
  }, [handleUnauthorized]);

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
        if (cancelled || handleUnauthorized(error)) {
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
  }, [handleUnauthorized]);

  const savedDisplayName = profile?.displayName ?? '';
  const isDirty =
    profile !== null && form.displayName.trim() !== savedDisplayName;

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

    const update: UpdateProfileInput = {
      displayName: form.displayName.trim() || null,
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
      await refresh();
    } catch (error) {
      if (handleUnauthorized(error)) {
        return;
      }
      if (error instanceof ApiClientError) {
        const fieldMap = getFieldErrorMap(error.fields);
        if (fieldMap.displayName) {
          setFieldErrors({ displayName: fieldMap.displayName });
        }
      }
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

  const accountEmail = session?.user.email ?? null;
  const hasDisplayName = Boolean(profile?.displayName?.trim());
  const profileName = profile?.displayName?.trim() || 'Your profile';
  const roleNames = (profile?.roles ?? session?.profile?.roles ?? [])
    .map(getRoleLabel)
    .join(', ');

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-7 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <header className="border-border bg-card flex flex-col justify-between gap-5 border p-6 sm:flex-row sm:items-end sm:p-8">
        <div className="space-y-2">
          <p className="text-primary font-mono text-xs font-semibold uppercase tracking-[0.16em]">
            <DitherText
              text="004 // ACCOUNT IDENTITY"
              triggerOnMount
              durationMs={340}
            />
          </p>
          <h1 className="text-3xl font-bold uppercase tracking-tight sm:text-4xl">
            <DitherText
              text="Your profile"
              triggerOnMount
              durationMs={380}
              showCursor
            />
          </h1>
          <p className="text-muted-foreground max-w-2xl text-sm leading-6 sm:text-base">
            Keep your details current so your coaching experience feels like
            yours.
          </p>
        </div>
        <div className="border-border bg-muted/50 text-muted-foreground inline-flex w-fit items-center gap-2 border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.12em]">
          <LockKeyhole className="text-primary size-3.5" aria-hidden="true" />
          <span>Account basics</span>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(17rem,0.8fr)]">
        <section className="min-w-0 space-y-5">
          <div className="bg-card border-border overflow-hidden border">
            <div className="border-border bg-muted/35 flex flex-col gap-5 border-b p-5 sm:flex-row sm:items-center sm:p-7">
              <div className="bg-primary/10 text-primary border-primary/25 flex size-16 shrink-0 items-center justify-center border font-mono text-xl font-semibold">
                {profile?.displayName ? (
                  initialsFor(profile.displayName)
                ) : (
                  <UserRound className="size-7" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-muted-foreground font-mono text-[10px] font-semibold uppercase tracking-[0.16em]">
                  DAWEM account
                </p>
                <h2 className="mt-1 truncate text-xl font-semibold">
                  {profile ? profileName : 'Your account profile'}
                </h2>
                <p className="text-muted-foreground mt-1 truncate text-sm">
                  {accountEmail ?? 'Your account details, in one place'}
                </p>
              </div>
              <div className="bg-card border-border text-muted-foreground inline-flex w-fit items-center gap-2 border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em]">
                <span
                  className={
                    profile && !hasDisplayName
                      ? 'bg-dewem-coral size-2 rounded-full'
                      : 'bg-primary size-2 rounded-full'
                  }
                />
                {profile && !hasDisplayName
                  ? 'Profile incomplete'
                  : roleNames || 'Personal profile'}
              </div>
            </div>

            <div className="p-5 sm:p-7">
              <div className="mb-6 flex flex-col gap-1">
                <h2 className="text-lg font-semibold">Personal details</h2>
                <p className="text-muted-foreground text-sm leading-6">
                  Choose the display name shown across your DAWEM workspace.
                </p>
              </div>

              {loadState === 'loading' && (
                <LoadingState label="Loading profile" rows={2} />
              )}

              {loadState === 'error' && (
                <ErrorState
                  title="We couldn't load your profile"
                  description={loadError}
                  onRetry={() => void loadProfile()}
                />
              )}

              {loadState === 'ready' && profile && (
                <form className="space-y-5" onSubmit={handleSubmit} noValidate>
                  {!hasDisplayName ? (
                    <div
                      role="status"
                      className="bg-accent/70 border-primary/20 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm"
                    >
                      <Sparkles
                        className="text-primary mt-0.5 size-4 shrink-0"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-medium">
                          Your display name isn&apos;t set yet
                        </p>
                        <p className="text-muted-foreground mt-0.5 text-xs leading-5">
                          Add a display name below so your coach and workspace
                          know how to address you.
                        </p>
                      </div>
                    </div>
                  ) : null}
                  <div className="space-y-2">
                    <label
                      htmlFor="display-name"
                      className="text-sm font-medium"
                    >
                      Display name
                    </label>
                    <Input
                      id="display-name"
                      autoComplete="name"
                      value={form.displayName}
                      onChange={(event: ChangeEvent<HTMLInputElement>) =>
                        updateField('displayName', event.target.value)
                      }
                      placeholder="Enter your display name"
                      maxLength={DISPLAY_NAME_MAX_LENGTH}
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
                        Up to {DISPLAY_NAME_MAX_LENGTH} characters. Leave blank
                        and save to clear it.
                      </p>
                    )}
                  </div>

                  {accountEmail ? (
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
                          value={accountEmail}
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
                  ) : null}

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
                          className="text-primary mt-0.5 size-4 shrink-0"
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
          <section className="bg-card border-border border p-5 sm:p-6">
            <div className="bg-accent text-primary mb-4 flex size-10 items-center justify-center">
              <Sparkles className="size-5" aria-hidden="true" />
            </div>
            <h2 className="font-semibold">Made for your coaching journey</h2>
            <p className="text-muted-foreground mt-2 text-sm leading-6">
              A clear, current profile helps keep your DAWEM experience
              personal. You can update your display name whenever you like.
            </p>
            <div className="text-muted-foreground mt-5 flex items-center gap-2 border-t pt-4 font-mono text-[11px] uppercase tracking-[0.1em]">
              <Check className="text-primary size-4" aria-hidden="true" />
              <span>Simple details. Your terms.</span>
            </div>
          </section>

          <section className="bg-card border-border border p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <div className="bg-secondary flex size-9 shrink-0 items-center justify-center">
                <LockKeyhole
                  className="text-muted-foreground size-4"
                  aria-hidden="true"
                />
              </div>
              <div>
                <h2 className="font-semibold">Just the essentials</h2>
                <p className="text-muted-foreground mt-1.5 text-sm leading-6">
                  Account status and roles are managed securely on the server.
                  Coaching preferences, progress, and health information belong
                  in their dedicated areas.
                </p>
              </div>
            </div>
            <div className="text-primary mt-5 inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.1em]">
              Your profile, your pace
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}
