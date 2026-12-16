'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, CircleAlert, LoaderCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useAccountRole } from '@/features/authorization/account-role-provider';
import { ApiClientError } from '@/lib/api-request';
import { verifyEmail } from './auth-api';
import { AuthSplitShell } from './auth-split-shell';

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
        setSession(session);
        if (!cancelled) {
          setState('verified');
        }
      } catch (error) {
        if (!cancelled) {
          setState('error');
          setErrorMessage(
            error instanceof ApiClientError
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
    >
      <div className="space-y-5 rounded-[20px] border border-[var(--fh-border)] bg-[var(--fh-surface-alt)] p-6 text-center">
        <div
          className={
            state === 'error'
              ? 'mx-auto flex size-12 items-center justify-center rounded-full bg-[#C35439]/12 text-[#C35439]'
              : state === 'verified'
                ? 'mx-auto flex size-12 items-center justify-center rounded-full bg-[#2FAD61]/14 text-[#2FAD61]'
                : 'mx-auto flex size-12 items-center justify-center rounded-full bg-[#C35439]/12 text-[#C35439]'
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
          <p className="font-inter-tight text-sm leading-6 text-[var(--fh-text-secondary)]">
            Validating your confirmation token…
          </p>
        ) : state === 'verified' ? (
          <>
            <p className="font-inter-tight text-sm leading-6 text-[var(--fh-text-secondary)]">
              Everything is set. Head into your workspace to get started.
            </p>
            <Button
              type="button"
              size="lg"
              onClick={() => {
                router.push('/');
                router.refresh();
              }}
              className="font-clash h-[54px] w-full cursor-pointer rounded-full bg-[#C35439] font-medium text-white hover:bg-[#b2472e]"
            >
              Open workspace
            </Button>
          </>
        ) : (
          <div className="flex flex-col gap-2.5">
            <Button
              asChild
              size="lg"
              className="font-clash h-[52px] rounded-full bg-[#C35439] font-medium text-white hover:bg-[#b2472e]"
            >
              <Link href="/login">Go to sign in</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="font-clash h-[50px] rounded-full border-[var(--fh-border)] bg-[var(--fh-surface)] text-[var(--fh-text)] hover:bg-[var(--fh-surface-muted)]"
            >
              <Link href="/register">Create a new account</Link>
            </Button>
          </div>
        )}
      </div>
    </AuthSplitShell>
  );
}
