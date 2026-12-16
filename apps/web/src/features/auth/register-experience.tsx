'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Mail,
} from 'lucide-react';
import {
  DISPLAY_NAME_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '@dewem/validators';

import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useAccountRole } from '@/features/authorization/account-role-provider';
import { ApiClientError, getFieldErrorMap } from '@/lib/api-request';
import {
  getSafeRedirectPath,
  registerAccount,
  resendVerification,
  validateConfirmPasswordField,
  validateDisplayNameField,
  validateEmailField,
  validateNewPasswordField,
} from './auth-api';
import {
  AuthAlertBanner,
  AuthPasswordField,
  AuthTextField,
} from './auth-fields';
import { AuthSplitShell } from './auth-split-shell';

export function RegisterExperience() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status, setSession } = useAccountRole();

  const redirectTo = getSafeRedirectPath(searchParams.get('redirectTo'), '/');

  const [step, setStep] = useState<1 | 2>(1);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [touched, setTouched] = useState({
    displayName: false,
    email: false,
    password: false,
    confirmPassword: false,
  });
  const [errors, setErrors] = useState<{
    displayName: string | null;
    email: string | null;
    password: string | null;
    confirmPassword: string | null;
  }>({
    displayName: null,
    email: null,
    password: null,
    confirmPassword: null,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [verificationMessage, setVerificationMessage] = useState<string | null>(
    null,
  );
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace(redirectTo);
    }
  }, [redirectTo, router, status]);

  function setFieldError(field: keyof typeof errors, message: string | null) {
    setErrors((prev) => ({ ...prev, [field]: message }));
  }

  function handleDisplayNameChange(value: string) {
    setDisplayName(value);
    setFormError(null);
    if (touched.displayName) {
      setFieldError('displayName', validateDisplayNameField(value));
    }
  }

  function handleEmailChange(value: string) {
    setEmail(value);
    setFormError(null);
    if (touched.email) {
      setFieldError('email', validateEmailField(value));
    }
  }

  function handlePasswordChange(value: string) {
    setPassword(value);
    setFormError(null);
    if (touched.password) {
      setFieldError('password', validateNewPasswordField(value));
    }
    if (touched.confirmPassword) {
      setFieldError(
        'confirmPassword',
        validateConfirmPasswordField(value, confirmPassword),
      );
    }
  }

  function handleConfirmPasswordChange(value: string) {
    setConfirmPassword(value);
    setFormError(null);
    if (touched.confirmPassword) {
      setFieldError(
        'confirmPassword',
        validateConfirmPasswordField(password, value),
      );
    }
  }

  function handleContinue() {
    const nextDisplayNameError = validateDisplayNameField(displayName);
    const nextEmailError = validateEmailField(email);
    setErrors((prev) => ({
      ...prev,
      displayName: nextDisplayNameError,
      email: nextEmailError,
    }));
    setTouched((prev) => ({ ...prev, displayName: true, email: true }));
    setFormError(null);

    if (!nextDisplayNameError && !nextEmailError) {
      setStep(2);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (step === 1) {
      handleContinue();
      return;
    }

    const nextDisplayNameError = validateDisplayNameField(displayName);
    const nextEmailError = validateEmailField(email);
    const nextPasswordError = validateNewPasswordField(password);
    const nextConfirmError = validateConfirmPasswordField(
      password,
      confirmPassword,
    );

    setErrors({
      displayName: nextDisplayNameError,
      email: nextEmailError,
      password: nextPasswordError,
      confirmPassword: nextConfirmError,
    });
    setTouched({
      displayName: true,
      email: true,
      password: true,
      confirmPassword: true,
    });
    setFormError(null);

    if (nextDisplayNameError || nextEmailError) {
      setStep(1);
      return;
    }

    if (nextPasswordError || nextConfirmError) {
      return;
    }

    setIsSubmitting(true);
    try {
      const trimmedName = displayName.trim();
      const result = await registerAccount({
        email: email.trim(),
        password,
        ...(trimmedName ? { displayName: trimmedName } : {}),
      });

      if (result.kind === 'authenticated') {
        setSession(result.session);
        router.replace(redirectTo);
        router.refresh();
        return;
      }

      setVerificationMessage(result.message);
    } catch (error) {
      if (error instanceof ApiClientError) {
        const fieldMap = getFieldErrorMap(error.fields);
        if (fieldMap.displayName || fieldMap.email || fieldMap.password) {
          setErrors((prev) => ({
            ...prev,
            ...(fieldMap.displayName
              ? { displayName: fieldMap.displayName }
              : {}),
            ...(fieldMap.email ? { email: fieldMap.email } : {}),
            ...(fieldMap.password ? { password: fieldMap.password } : {}),
          }));
          if (fieldMap.displayName || fieldMap.email) {
            setStep(1);
          }
        }
        setFormError(error.message);
      } else {
        setFormError(
          'Unable to create your account right now. Please try again.',
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResend() {
    setIsResending(true);
    setResendMessage(null);
    try {
      const response = await resendVerification({ email: email.trim() });
      setResendMessage(response.message);
    } catch (error) {
      setResendMessage(
        error instanceof ApiClientError
          ? error.message
          : 'Could not resend verification email right now.',
      );
    } finally {
      setIsResending(false);
    }
  }

  const loginHref =
    redirectTo !== '/'
      ? `/login?redirectTo=${encodeURIComponent(redirectTo)}`
      : '/login';

  if (verificationMessage) {
    return (
      <AuthSplitShell
        title="Check your email"
        description={verificationMessage}
        badge="Verify Email · تأكيد البريد"
      >
        <div className="space-y-5 rounded-[20px] border border-[var(--fh-border)] bg-[var(--fh-surface-alt)] p-6">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#C35439]/12 text-[#C35439]">
            <Mail className="size-6" aria-hidden="true" />
          </div>
          <p className="font-inter-tight text-center text-sm leading-6 text-[var(--fh-text-secondary)]">
            Open the verification link sent to{' '}
            <span className="font-medium text-[var(--fh-text)]">
              {email.trim()}
            </span>{' '}
            to activate your Dewem account.
          </p>

          {resendMessage ? (
            <p className="flex items-center justify-center gap-2 rounded-[14px] bg-[var(--fh-surface-muted)] px-3.5 py-2.5 text-xs leading-5 text-[var(--fh-text)]">
              <CheckCircle2
                className="size-4 shrink-0 text-[#2FAD61]"
                aria-hidden="true"
              />
              <span>{resendMessage}</span>
            </p>
          ) : null}

          <div className="flex flex-col gap-2.5">
            <Button
              asChild
              size="lg"
              className="font-clash h-[52px] rounded-full bg-[#C35439] font-medium text-white hover:bg-[#b2472e]"
            >
              <Link href="/login">Back to sign in</Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={isResending}
              onClick={() => void handleResend()}
              className="font-clash h-[50px] cursor-pointer rounded-full border-[var(--fh-border)] bg-[var(--fh-surface)] text-[var(--fh-text)] hover:bg-[var(--fh-surface-muted)]"
            >
              {isResending ? (
                <>
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                  Sending again…
                </>
              ) : (
                'Resend verification email'
              )}
            </Button>
          </div>
        </div>
      </AuthSplitShell>
    );
  }

  return (
    <AuthSplitShell
      title="Create a new account"
      description="Start your transformation with Dewem in two quick steps."
      badge="Join Dewem · يلاّ نبداو"
    >
      {/* Step Indicator */}
      <div className="mb-6 flex items-center justify-center gap-2.5">
        <div
          className={`flex items-center gap-2 ${
            step >= 1 ? 'text-[#C35439]' : 'text-[var(--fh-text-muted)]'
          }`}
        >
          <span
            className={`font-clash flex size-7 items-center justify-center rounded-full border text-xs font-semibold transition-colors ${
              step >= 1
                ? 'border-[#C35439] bg-[#C35439] text-white'
                : 'border-[var(--fh-border)]'
            }`}
          >
            1
          </span>
          <span className="font-clash text-xs font-medium sm:text-sm">
            Basic Info
          </span>
        </div>

        <div
          className={`h-px w-10 transition-colors ${
            step >= 2 ? 'bg-[#C35439]' : 'bg-[var(--fh-border)]'
          }`}
          aria-hidden="true"
        />

        <div
          className={`flex items-center gap-2 ${
            step >= 2 ? 'text-[#C35439]' : 'text-[var(--fh-text-muted)]'
          }`}
        >
          <span
            className={`font-clash flex size-7 items-center justify-center rounded-full border text-xs font-semibold transition-colors ${
              step >= 2
                ? 'border-[#C35439] bg-[#C35439] text-white'
                : 'border-[var(--fh-border)]'
            }`}
          >
            2
          </span>
          <span className="font-clash text-xs font-medium sm:text-sm">
            Password
          </span>
        </div>
      </div>

      <form className="space-y-5" onSubmit={handleSubmit} noValidate>
        {step === 1 ? (
          <div className="space-y-4">
            <AuthTextField
              id="register-display-name"
              label="Full name (optional)"
              type="text"
              value={displayName}
              onChange={handleDisplayNameChange}
              onBlur={() => {
                setTouched((prev) => ({ ...prev, displayName: true }));
                setFieldError(
                  'displayName',
                  validateDisplayNameField(displayName),
                );
              }}
              placeholder="Amine Ben Salah"
              autoComplete="name"
              maxLength={DISPLAY_NAME_MAX_LENGTH}
              disabled={isSubmitting}
              error={touched.displayName ? errors.displayName : null}
            />

            <AuthTextField
              id="register-email"
              label="Email address"
              type="email"
              value={email}
              onChange={handleEmailChange}
              onBlur={() => {
                setTouched((prev) => ({ ...prev, email: true }));
                setFieldError('email', validateEmailField(email));
              }}
              placeholder="you@dewem.tn"
              autoComplete="email"
              maxLength={254}
              required
              disabled={isSubmitting}
              error={touched.email ? errors.email : null}
            />

            <Button
              type="submit"
              size="lg"
              className="font-clash h-[54px] w-full cursor-pointer rounded-full bg-[#C35439] text-[16px] font-medium tracking-[-0.02em] text-white shadow-[0_8px_24px_rgba(195,84,57,0.24)] transition-colors hover:bg-[#b2472e]"
            >
              Continue
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <AuthPasswordField
              id="register-password"
              label="Password"
              value={password}
              onChange={handlePasswordChange}
              onBlur={() => {
                setTouched((prev) => ({ ...prev, password: true }));
                setFieldError('password', validateNewPasswordField(password));
              }}
              placeholder={`At least ${PASSWORD_MIN_LENGTH} characters`}
              autoComplete="new-password"
              maxLength={PASSWORD_MAX_LENGTH}
              required
              disabled={isSubmitting}
              error={touched.password ? errors.password : null}
              hint={`Use ${PASSWORD_MIN_LENGTH}–${PASSWORD_MAX_LENGTH} characters`}
            />

            <AuthPasswordField
              id="register-confirm-password"
              label="Confirm password"
              value={confirmPassword}
              onChange={handleConfirmPasswordChange}
              onBlur={() => {
                setTouched((prev) => ({ ...prev, confirmPassword: true }));
                setFieldError(
                  'confirmPassword',
                  validateConfirmPasswordField(password, confirmPassword),
                );
              }}
              placeholder="Re-enter your password"
              autoComplete="new-password"
              maxLength={PASSWORD_MAX_LENGTH}
              required
              disabled={isSubmitting}
              error={touched.confirmPassword ? errors.confirmPassword : null}
            />

            {formError ? <AuthAlertBanner message={formError} /> : null}

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => {
                  setFormError(null);
                  setStep(1);
                }}
                disabled={isSubmitting}
                className="font-clash h-[54px] flex-1 cursor-pointer rounded-full border-[var(--fh-border)] bg-[var(--fh-surface-muted)] text-[var(--fh-text)] hover:bg-[var(--fh-border)]"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
                Back
              </Button>
              <Button
                type="submit"
                size="lg"
                disabled={isSubmitting}
                className="font-clash h-[54px] flex-1 cursor-pointer rounded-full bg-[#C35439] text-[16px] font-medium tracking-[-0.02em] text-white shadow-[0_8px_24px_rgba(195,84,57,0.24)] transition-colors hover:bg-[#b2472e]"
              >
                {isSubmitting ? (
                  <>
                    <LoaderCircle className="animate-spin" aria-hidden="true" />
                    Creating…
                  </>
                ) : (
                  'Create account'
                )}
              </Button>
            </div>
          </div>
        )}

        <div className="relative py-1">
          <div className="absolute inset-0 flex items-center">
            <Separator className="bg-[var(--fh-border)]" />
          </div>
          <div className="relative flex justify-center text-[11px] uppercase">
            <span className="bg-[var(--fh-surface)] px-3 tracking-wider text-[var(--fh-text-muted)]">
              Or
            </span>
          </div>
        </div>

        <p className="font-inter-tight text-center text-sm text-[var(--fh-text-secondary)]">
          Already have an account?{' '}
          <Link
            href={loginHref}
            className="font-medium text-[#C35439] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </form>
    </AuthSplitShell>
  );
}
