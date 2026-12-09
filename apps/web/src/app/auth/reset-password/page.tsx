import type { Metadata } from 'next';
import { Suspense } from 'react';

import { AuthPageLoading } from '@/features/auth/auth-page-loading';
import { ResetPasswordExperience } from '@/features/auth/reset-password-experience';

export const metadata: Metadata = {
  title: 'Choose new password',
  description: 'Choose a new password for your Dewem account.',
};

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<AuthPageLoading label="Loading password recovery" />}>
      <ResetPasswordExperience />
    </Suspense>
  );
}
