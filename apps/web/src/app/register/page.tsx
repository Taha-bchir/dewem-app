import type { Metadata } from 'next';
import { Suspense } from 'react';

import { AuthPageLoading } from '@/features/auth/auth-page-loading';
import { RegisterExperience } from '@/features/auth/register-experience';

export const metadata: Metadata = {
  title: 'Create account',
  description: 'Create your Dewem training and coaching workspace account.',
};

export default function RegisterPage() {
  return (
    <Suspense fallback={<AuthPageLoading label="Loading registration" />}>
      <RegisterExperience />
    </Suspense>
  );
}
