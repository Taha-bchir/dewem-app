import type { Metadata, Viewport } from 'next';
import { Inter, Inter_Tight, Manrope, Urbanist } from 'next/font/google';
import { AccountRoleProvider } from '@/features/authorization/account-role-provider';
import { ThemeProvider } from '@/components/theme-provider';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const interTight = Inter_Tight({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter-tight',
  display: 'swap',
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-manrope',
  display: 'swap',
});

const urbanist = Urbanist({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-urbanist',
  display: 'swap',
});

export const viewport: Viewport = {
  colorScheme: 'light dark',
};

export const metadata: Metadata = {
  title: {
    default: 'Dewem — Your Private Fitness & Body Transformation Coach',
    template: '%s | Dewem',
  },
  description:
    'Dewem is an all-in-one fitness, bodybuilding, and health tracking app designed to help you build the body you want with smart guidance, real coaches, and complete tracking.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${interTight.variable} ${manrope.variable} ${urbanist.variable}`}
    >
      <body className="bg-background text-foreground min-h-screen font-sans antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
        >
          <AccountRoleProvider>{children}</AccountRoleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
