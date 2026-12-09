import type { Metadata } from 'next';
import { Suspense } from 'react';

import { AuthPageLoading } from '@/features/auth/auth-page-loading';
import { ConfirmEmailExperience } from '@/features/auth/confirm-email-experience';

export const metadata: Metadata = {
  title: 'Verify email',
  description: 'Confirm your email address for your Dewem account.',
};

export default function ConfirmEmailPage() {
  return (
    <Suspense fallback={<AuthPageLoading label="Verifying email" />}>
      <ConfirmEmailExperience />
    </Suspense>
  );
}
