import type { Metadata } from 'next';
import { HomeExperience } from '@/components/home-experience';
import { FirstVisitGate } from '@/features/onboarding/first-visit-gate';

export const metadata: Metadata = { title: 'Home' };

export default function HomePage() {
  return (
    <FirstVisitGate>
      <HomeExperience />
    </FirstVisitGate>
  );
}
