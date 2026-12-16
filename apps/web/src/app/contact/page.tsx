import type { Metadata } from 'next';
import { FithubContactPage } from '@/components/fithub/fithub-contact';

export const metadata: Metadata = {
  title: 'Contact Us',
  description:
    'Need support or want to learn more about Dewem? Get in touch and we will respond as soon as possible.',
};

export default function ContactPage() {
  return <FithubContactPage />;
}
