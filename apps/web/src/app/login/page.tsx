import type { Metadata } from 'next';
import { Suspense } from 'react';

import { AuthPageLoading } from '@/features/auth/auth-page-loading';
import { LoginExperience } from '@/features/auth/login-experience';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to your Dewem training and coaching workspace.',
};

export default function LoginPage() {
  return (
    <Suspense fallback={<AuthPageLoading label="Loading sign in" />}>
      <LoginExperience />
    </Suspense>
  );
}
