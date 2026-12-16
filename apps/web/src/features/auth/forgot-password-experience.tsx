'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, LoaderCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { ApiClientError } from '@/lib/api-request';
import { requestPasswordReset, validateEmailField } from './auth-api';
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
        error instanceof ApiClientError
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
      badge="Recovery · استرجاع الحساب"
    >
      {successMessage ? (
        <div className="space-y-5 rounded-[20px] border border-[var(--fh-border)] bg-[var(--fh-surface-alt)] p-6 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#C35439]/12 text-[#C35439]">
            <CheckCircle2 className="size-6" aria-hidden="true" />
          </div>
          <p className="font-inter-tight text-sm leading-6 text-[var(--fh-text-secondary)]">
            Open the link in your email to choose a new password.
          </p>
          <Button
            asChild
            size="lg"
            className="font-clash h-[52px] w-full rounded-full bg-[#C35439] font-medium text-white hover:bg-[#b2472e]"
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
            placeholder="you@dewem.tn"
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
            className="font-clash h-[54px] w-full cursor-pointer rounded-full bg-[#C35439] text-[16px] font-medium tracking-[-0.02em] text-white shadow-[0_8px_24px_rgba(195,84,57,0.24)] transition-colors hover:bg-[#b2472e]"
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

          <p className="font-inter-tight text-center text-sm text-[var(--fh-text-secondary)]">
            Remembered your password?{' '}
            <Link
              href="/login"
              className="font-medium text-[#C35439] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </form>
      )}
    </AuthSplitShell>
  );
}
