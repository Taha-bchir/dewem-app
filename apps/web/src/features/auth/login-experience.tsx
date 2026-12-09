'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, LoaderCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useAccountRole } from '@/features/authorization/account-role-provider';
import {
  AuthApiError,
  getFieldErrorMap,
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
import { markOnboardingCompleted } from './onboarding-storage';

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
        error instanceof AuthApiError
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
      markOnboardingCompleted();
      setSession(session);
      router.replace(redirectTo);
      router.refresh();
    } catch (error) {
      if (error instanceof AuthApiError) {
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
      description="Enter your email and password to access your workspace"
      showcaseImage="/images/onboarding-coaching.jpg"
      showcaseImageAlt="A Dewem fitness coach guiding a member during training."
    >
      <form className="space-y-5" onSubmit={handleSubmit} noValidate>
        {showSignedOutNotice && !formError ? (
          <div
            role="status"
            className="bg-accent text-accent-foreground flex items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm"
          >
            <CheckCircle2
              className="text-primary size-4 shrink-0"
              aria-hidden="true"
            />
            <span>You have been signed out.</span>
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
            placeholder="you@dewem.com"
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
                className="text-primary text-xs font-medium hover:underline"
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
                    className="text-foreground hover:text-primary inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-4 disabled:opacity-60"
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
                    <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
                      {resendState === 'sent' ? (
                        <CheckCircle2
                          className="text-primary size-3.5 shrink-0"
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
          className="bg-primary text-primary-foreground hover:bg-primary/90 h-11 w-full rounded-lg font-medium shadow-sm"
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
            <Separator />
          </div>
          <div className="relative flex justify-center text-[11px] uppercase">
            <span className="bg-background text-muted-foreground px-2.5 tracking-wider">
              Or
            </span>
          </div>
        </div>

        <p className="text-muted-foreground text-center text-sm">
          Don&apos;t have an account?{' '}
          <Link
            href={registerHref}
            className="text-primary font-medium hover:underline"
          >
            Create one
          </Link>
        </p>
      </form>
    </AuthSplitShell>
  );
}
