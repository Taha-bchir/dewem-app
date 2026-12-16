import type { Metadata } from 'next';
import { SplashScreen } from '@/features/onboarding/first-visit-gate';

export const metadata: Metadata = { title: 'Splash screen' };

export default function SplashScreenPage() {
  return <SplashScreen />;
}
