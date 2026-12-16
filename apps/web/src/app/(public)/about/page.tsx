import type { Metadata } from 'next';
import { AboutContent } from '@/components/public/about-content';

export const metadata: Metadata = { title: 'About' };

export default function AboutPage() {
  return <AboutContent />;
}
