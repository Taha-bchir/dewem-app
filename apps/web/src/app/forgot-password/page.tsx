import type { Metadata } from 'next';

import { ForgotPasswordExperience } from '@/features/auth/forgot-password-experience';

export const metadata: Metadata = {
  title: 'Reset password',
  description: 'Request a password reset link for your Dewem account.',
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordExperience />;
}
