import type { Metadata } from 'next';
import { CoachDirectory } from '@/components/public/coach-directory';

export const metadata: Metadata = { title: 'Coaches' };

export default function CoachesPage() {
  return <CoachDirectory />;
}
