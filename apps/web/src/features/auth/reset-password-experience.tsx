'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, CircleAlert, LoaderCircle } from 'lucide-react';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@dewem/validators';

import { Button } from '@/components/ui/button';
import { useAccountRole } from '@/features/authorization/account-role-provider';
import { ApiClientError } from '@/lib/api-request';
import {
  resetPassword,
  validateConfirmPasswordField,
  validateNewPasswordField,
} from './auth-api';
import { AuthAlertBanner, AuthPasswordField } from './auth-fields';
import { AuthSplitShell } from './auth-split-shell';

export function ResetPasswordExperience() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setSession } = useAccountRole();

  const tokenHash = searchParams.get('token_hash')?.trim() ?? '';
  const type = searchParams.get('type')?.trim() ?? '';
  const hasValidLink = Boolean(tokenHash) && (!type || type === 'recovery');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [touched, setTouched] = useState({
    password: false,
    confirmPassword: false,
  });
  const [errors, setErrors] = useState<{
    password: string | null;
    confirmPassword: string | null;
  }>({ password: null, confirmPassword: null });
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextPasswordError = validateNewPasswordField(password);
    const nextConfirmError = validateConfirmPasswordField(
      password,
      confirmPassword,
    );
    setErrors({
      password: nextPasswordError,
      confirmPassword: nextConfirmError,
    });
    setTouched({ password: true, confirmPassword: true });
    setFormError(null);

    if (nextPasswordError || nextConfirmError) {
      return;
    }

    setIsSubmitting(true);
    try {
      const session = await resetPassword({ tokenHash, password });
      setSession(session);
      setIsComplete(true);
    } catch (error) {
      setFormError(
        error instanceof ApiClientError
          ? error.message
          : 'Unable to reset your password right now. Request a new link and try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthSplitShell
      title={
        isComplete
          ? 'Password updated'
          : hasValidLink
            ? 'Choose a new password'
            : 'Recovery link unavailable'
      }
      description={
        isComplete
          ? 'Your password has been updated and you are signed in'
          : hasValidLink
            ? 'Enter a new password for your Dewem account'
            : 'This password reset link is incomplete or has expired'
      }
    >
      {!hasValidLink ? (
        <div className="space-y-5 rounded-[20px] border border-[var(--fh-border)] bg-[var(--fh-surface-alt)] p-6 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#C35439]/12 text-[#C35439]">
            <CircleAlert className="size-6" aria-hidden="true" />
          </div>
          <p className="font-inter-tight text-sm leading-6 text-[var(--fh-text-secondary)]">
            Open the link from your email again, or request a new password reset
            email.
          </p>
          <div className="flex flex-col gap-2.5">
            <Button
              asChild
              size="lg"
              className="font-clash h-[52px] rounded-full bg-[#C35439] font-medium text-white hover:bg-[#b2472e]"
            >
              <Link href="/forgot-password">Request a new link</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="font-clash h-[50px] rounded-full border-[var(--fh-border)] bg-[var(--fh-surface)] text-[var(--fh-text)] hover:bg-[var(--fh-surface-muted)]"
            >
              <Link href="/login">Back to sign in</Link>
            </Button>
          </div>
        </div>
      ) : isComplete ? (
        <div className="space-y-5 rounded-[20px] border border-[var(--fh-border)] bg-[var(--fh-surface-alt)] p-6 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#2FAD61]/14 text-[#2FAD61]">
            <CheckCircle2 className="size-6" aria-hidden="true" />
          </div>
          <p className="font-inter-tight text-sm leading-6 text-[var(--fh-text-secondary)]">
            Your Dewem session is active and ready.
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
            Continue to workspace
          </Button>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <AuthPasswordField
            id="reset-new-password"
            label="New password"
            value={password}
            onChange={(value) => {
              setPassword(value);
              setFormError(null);
              if (touched.password) {
                setErrors((prev) => ({
                  ...prev,
                  password: validateNewPasswordField(value),
                }));
              }
              if (touched.confirmPassword) {
                setErrors((prev) => ({
                  ...prev,
                  confirmPassword: validateConfirmPasswordField(
                    value,
                    confirmPassword,
                  ),
                }));
              }
            }}
            onBlur={() => {
              setTouched((prev) => ({ ...prev, password: true }));
              setErrors((prev) => ({
                ...prev,
                password: validateNewPasswordField(password),
              }));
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
            id="reset-confirm-password"
            label="Confirm new password"
            value={confirmPassword}
            onChange={(value) => {
              setConfirmPassword(value);
              setFormError(null);
              if (touched.confirmPassword) {
                setErrors((prev) => ({
                  ...prev,
                  confirmPassword: validateConfirmPasswordField(
                    password,
                    value,
                  ),
                }));
              }
            }}
            onBlur={() => {
              setTouched((prev) => ({ ...prev, confirmPassword: true }));
              setErrors((prev) => ({
                ...prev,
                confirmPassword: validateConfirmPasswordField(
                  password,
                  confirmPassword,
                ),
              }));
            }}
            placeholder="Re-enter your new password"
            autoComplete="new-password"
            maxLength={PASSWORD_MAX_LENGTH}
            required
            disabled={isSubmitting}
            error={touched.confirmPassword ? errors.confirmPassword : null}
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
                Updating password…
              </>
            ) : (
              'Update password'
            )}
          </Button>
        </form>
      )}
    </AuthSplitShell>
  );
}
