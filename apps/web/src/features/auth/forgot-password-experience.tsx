'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, LoaderCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  AuthApiError,
  requestPasswordReset,
  validateEmailField,
} from './auth-api';
import { AuthAlertBanner, AuthTextField } from './auth-fields';
import { AuthSplitShell } from './auth-split-shell';

export function ForgotPasswordExperience() {
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextEmailError = validateEmailField(email);
    setEmailError(nextEmailError);
    setTouched(true);
    setFormError(null);

    if (nextEmailError) {
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await requestPasswordReset({ email: email.trim() });
      setSuccessMessage(response.message);
    } catch (error) {
      setFormError(
        error instanceof AuthApiError
          ? error.message
          : 'Unable to send reset link right now. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthSplitShell
      title={successMessage ? 'Check your email' : 'Reset your password'}
      description={
        successMessage
          ? successMessage
          : 'Enter your email address and we will send you a recovery link'
      }
      showcaseImage="/images/onboarding-nutrition.jpg"
      showcaseImageAlt="A fresh balanced meal prepared for everyday energy."
    >
      {successMessage ? (
        <div className="bg-card space-y-5 rounded-xl border p-6 text-center shadow-sm">
          <div className="bg-primary/10 text-primary mx-auto flex size-12 items-center justify-center rounded-full">
            <CheckCircle2 className="size-6" aria-hidden="true" />
          </div>
          <p className="text-muted-foreground text-sm leading-6">
            Open the link in your email to choose a new password.
          </p>
          <Button
            asChild
            size="lg"
            className="h-11 w-full rounded-lg font-medium"
          >
            <Link href="/login">Back to sign in</Link>
          </Button>
        </div>
      ) : (
        <form className="space-y-5" onSubmit={handleSubmit} noValidate>
          <AuthTextField
            id="forgot-email"
            label="Email address"
            type="email"
            value={email}
            onChange={(value) => {
              setEmail(value);
              setFormError(null);
              if (touched) {
                setEmailError(validateEmailField(value));
              }
            }}
            onBlur={() => {
              setTouched(true);
              setEmailError(validateEmailField(email));
            }}
            placeholder="you@dewem.com"
            autoComplete="email"
            maxLength={254}
            required
            disabled={isSubmitting}
            error={touched ? emailError : null}
          />

          {formError ? <AuthAlertBanner message={formError} /> : null}

          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting}
            className="bg-primary text-primary-foreground hover:bg-primary/90 h-11 w-full rounded-lg font-medium shadow-sm"
          >
            {isSubmitting ? (
              <>
                <LoaderCircle className="animate-spin" aria-hidden="true" />
                Sending link…
              </>
            ) : (
              'Send reset link'
            )}
          </Button>

          <p className="text-muted-foreground text-center text-sm">
            Remembered your password?{' '}
            <Link
              href="/login"
              className="text-primary font-medium hover:underline"
            >
              Sign in
            </Link>
          </p>
        </form>
      )}
    </AuthSplitShell>
  );
}
