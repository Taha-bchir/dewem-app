'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, LoaderCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useAccountRole } from '@/features/authorization/account-role-provider';
import { ApiClientError, getFieldErrorMap } from '@/lib/api-request';
import {
  getSafeRedirectPath,
  resendVerification,
  signIn,
  validateEmailField,
  validateSignInPasswordField,
} from './auth-api';
import {
  AuthAlertBanner,
  AuthPasswordField,
  AuthTextField,
} from './auth-fields';
import { AuthSplitShell } from './auth-split-shell';

export function LoginExperience() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status, setSession } = useAccountRole();

  const redirectTo = getSafeRedirectPath(searchParams.get('redirectTo'), '/');
  const signedOut = searchParams.get('signedOut') === '1';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({ email: false, password: false });
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [showSignedOutNotice, setShowSignedOutNotice] = useState(signedOut);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendState, setResendState] = useState<
    'idle' | 'sending' | 'sent' | 'error'
  >('idle');
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace(redirectTo);
    }
  }, [redirectTo, router, status]);

  function handleEmailChange(value: string) {
    setEmail(value);
    setFormError(null);
    setShowSignedOutNotice(false);
    setNeedsVerification(false);
    setResendState('idle');
    if (touched.email) {
      setEmailError(validateEmailField(value));
    }
  }

  function handlePasswordChange(value: string) {
    setPassword(value);
    setFormError(null);
    setShowSignedOutNotice(false);
    if (touched.password) {
      setPasswordError(validateSignInPasswordField(value));
    }
  }

  async function handleResendVerification() {
    const emailValidation = validateEmailField(email);
    if (emailValidation) {
      setEmailError(emailValidation);
      setTouched((prev) => ({ ...prev, email: true }));
      return;
    }

    setResendState('sending');
    setResendMessage(null);
    try {
      const response = await resendVerification({ email: email.trim() });
      setResendState('sent');
      setResendMessage(response.message);
    } catch (error) {
      setResendState('error');
      setResendMessage(
        error instanceof ApiClientError
          ? error.message
          : 'Could not resend the verification email right now.',
      );
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextEmailError = validateEmailField(email);
    const nextPasswordError = validateSignInPasswordField(password);
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    setTouched({ email: true, password: true });
    setFormError(null);
    setNeedsVerification(false);

    if (nextEmailError || nextPasswordError) {
      return;
    }

    setIsSubmitting(true);
    try {
      const session = await signIn({ email: email.trim(), password });
      setSession(session);
      router.replace(redirectTo);
      router.refresh();
    } catch (error) {
      if (error instanceof ApiClientError) {
        const fieldMap = getFieldErrorMap(error.fields);
        if (fieldMap.email) {
          setEmailError(fieldMap.email);
        }
        if (fieldMap.password) {
          setPasswordError(fieldMap.password);
        }
        setFormError(error.message);
        setNeedsVerification(error.code === 'EMAIL_NOT_VERIFIED');
      } else {
        setFormError('Unable to sign in right now. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const registerHref =
    redirectTo !== '/'
      ? `/register?redirectTo=${encodeURIComponent(redirectTo)}`
      : '/register';

  return (
    <AuthSplitShell
      title="Sign in to your account"
      description="Welcome back — enter your details to continue your training."
      badge="Sign In · مرحبا بيك"
    >
      <form className="space-y-5" onSubmit={handleSubmit} noValidate>
        {showSignedOutNotice && !formError ? (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-[14px] border border-[var(--fh-border)] bg-[var(--fh-surface-muted)] px-3.5 py-2.5 text-sm text-[var(--fh-text)]"
          >
            <CheckCircle2
              className="size-4 shrink-0 text-[#2FAD61]"
              aria-hidden="true"
            />
            <span className="font-inter-tight">You have been signed out.</span>
          </div>
        ) : null}

        <div className="space-y-4">
          <AuthTextField
            id="login-email"
            label="Email address"
            type="email"
            value={email}
            onChange={handleEmailChange}
            onBlur={() => {
              setTouched((prev) => ({ ...prev, email: true }));
              setEmailError(validateEmailField(email));
            }}
            placeholder="you@dewem.tn"
            autoComplete="email"
            maxLength={254}
            required
            disabled={isSubmitting}
            error={touched.email ? emailError : null}
          />

          <AuthPasswordField
            id="login-password"
            label="Password"
            value={password}
            onChange={handlePasswordChange}
            onBlur={() => {
              setTouched((prev) => ({ ...prev, password: true }));
              setPasswordError(validateSignInPasswordField(password));
            }}
            placeholder="Enter your password"
            autoComplete="current-password"
            maxLength={1024}
            required
            disabled={isSubmitting}
            error={touched.password ? passwordError : null}
            labelRight={
              <Link
                href="/forgot-password"
                className="font-inter-tight text-xs font-medium text-[#C35439] hover:underline"
              >
                Forgot your password?
              </Link>
            }
          />
        </div>

        {formError ? (
          <AuthAlertBanner
            message={formError}
            action={
              needsVerification ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => void handleResendVerification()}
                    disabled={resendState === 'sending'}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[var(--fh-text)] underline underline-offset-4 hover:text-[#C35439] disabled:opacity-60"
                  >
                    {resendState === 'sending' ? (
                      <>
                        <LoaderCircle
                          className="size-3.5 animate-spin"
                          aria-hidden="true"
                        />
                        Sending verification link…
                      </>
                    ) : (
                      'Resend verification email'
                    )}
                  </button>
                  {resendMessage ? (
                    <p className="flex items-center gap-1.5 text-xs text-[var(--fh-text-secondary)]">
                      {resendState === 'sent' ? (
                        <CheckCircle2
                          className="size-3.5 shrink-0 text-[#2FAD61]"
                          aria-hidden="true"
                        />
                      ) : null}
                      <span>{resendMessage}</span>
                    </p>
                  ) : null}
                </div>
              ) : undefined
            }
          />
        ) : null}

        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="font-clash h-[54px] w-full cursor-pointer rounded-full bg-[#C35439] text-[16px] font-medium tracking-[-0.02em] text-white shadow-[0_8px_24px_rgba(195,84,57,0.24)] transition-colors hover:bg-[#b2472e]"
        >
          {isSubmitting ? (
            <>
              <LoaderCircle className="animate-spin" aria-hidden="true" />
              Signing in…
            </>
          ) : (
            'Sign in'
          )}
        </Button>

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
          Don&apos;t have an account?{' '}
          <Link
            href={registerHref}
            className="font-medium text-[#C35439] hover:underline"
          >
            Create one
          </Link>
        </p>
      </form>
    </AuthSplitShell>
  );
}
