import type { Metadata } from 'next';
import { AccountRoleProvider } from '@/features/authorization/account-role-provider';
import { FirstVisitGate } from '@/features/onboarding/first-visit-gate';
import { ThemeProvider } from '@/components/theme-provider';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Dewem',
    template: '%s | Dewem',
  },
  description: 'Dewem training and coaching workspace',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-background text-foreground min-h-screen font-sans antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
        >
          <FirstVisitGate>
            <AccountRoleProvider>{children}</AccountRoleProvider>
          </FirstVisitGate>
        </ThemeProvider>
      </body>
    </html>
  );
}
