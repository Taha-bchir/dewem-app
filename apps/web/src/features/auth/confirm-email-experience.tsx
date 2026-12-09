'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, CircleAlert, LoaderCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useAccountRole } from '@/features/authorization/account-role-provider';
import { AuthApiError, verifyEmail } from './auth-api';
import { AuthSplitShell } from './auth-split-shell';
import { markOnboardingCompleted } from './onboarding-storage';

type ConfirmState = 'verifying' | 'verified' | 'error';

export function ConfirmEmailExperience() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setSession } = useAccountRole();

  const tokenHash = searchParams.get('token_hash')?.trim() ?? '';
  const type = searchParams.get('type')?.trim() ?? '';
  const hasValidParams =
    Boolean(tokenHash) && (!type || type === 'email' || type === 'signup');

  const [state, setState] = useState<ConfirmState>(
    hasValidParams ? 'verifying' : 'error',
  );
  const [errorMessage, setErrorMessage] = useState(
    hasValidParams
      ? ''
      : 'This verification link is incomplete or invalid. Open the link from your email again.',
  );

  useEffect(() => {
    if (!hasValidParams) {
      return;
    }

    let cancelled = false;

    async function confirm() {
      try {
        const session = await verifyEmail({ tokenHash });
        markOnboardingCompleted();
        setSession(session);
        if (!cancelled) {
          setState('verified');
        }
      } catch (error) {
        if (!cancelled) {
          setState('error');
          setErrorMessage(
            error instanceof AuthApiError
              ? error.message
              : 'We could not verify your email. Request a new link and try again.',
          );
        }
      }
    }

    void confirm();

    return () => {
      cancelled = true;
    };
  }, [hasValidParams, setSession, tokenHash]);

  return (
    <AuthSplitShell
      title={
        state === 'verifying'
          ? 'Verifying your email'
          : state === 'verified'
            ? 'Email verified'
            : 'Verification failed'
      }
      description={
        state === 'verifying'
          ? 'Hold on a moment while we confirm your Dewem account'
          : state === 'verified'
            ? 'Your email is confirmed and your session is active'
            : errorMessage
      }
      showcaseImage="/images/onboarding-strength.jpg"
      showcaseImageAlt="An athlete preparing for a barbell strength exercise."
    >
      <div className="bg-card space-y-5 rounded-xl border p-6 text-center shadow-sm">
        <div
          className={
            state === 'error'
              ? 'bg-destructive/10 text-destructive mx-auto flex size-12 items-center justify-center rounded-full'
              : 'bg-primary/10 text-primary mx-auto flex size-12 items-center justify-center rounded-full'
          }
        >
          {state === 'verifying' ? (
            <LoaderCircle className="size-6 animate-spin" aria-hidden="true" />
          ) : state === 'verified' ? (
            <CheckCircle2 className="size-6" aria-hidden="true" />
          ) : (
            <CircleAlert className="size-6" aria-hidden="true" />
          )}
        </div>

        {state === 'verifying' ? (
          <p className="text-muted-foreground text-sm leading-6">
            Validating your confirmation token…
          </p>
        ) : state === 'verified' ? (
          <>
            <p className="text-muted-foreground text-sm leading-6">
              Everything is set. Head into your workspace to get started.
            </p>
            <Button
              type="button"
              size="lg"
              onClick={() => {
                router.push('/');
                router.refresh();
              }}
              className="bg-primary text-primary-foreground hover:bg-primary/90 h-11 w-full rounded-lg font-medium"
            >
              Open workspace
            </Button>
          </>
        ) : (
          <div className="flex flex-col gap-2.5">
            <Button asChild size="lg" className="h-11 rounded-lg font-medium">
              <Link href="/login">Go to sign in</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="h-11 rounded-lg"
            >
              <Link href="/register">Create a new account</Link>
            </Button>
          </div>
        )}
      </div>
    </AuthSplitShell>
  );
}
