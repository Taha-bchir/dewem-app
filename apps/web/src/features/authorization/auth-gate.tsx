'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { CircleAlert, LockKeyhole, RefreshCw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { AuthPageLoading } from '@/features/auth/auth-page-loading';
import { useAccountRole } from './account-role-provider';

function buildLoginHref(pathname: string | null) {
  if (!pathname || pathname === '/') {
    return '/login';
  }
  return `/login?redirectTo=${encodeURIComponent(pathname)}`;
}

/**
 * Client-side gate for protected account screens.
 * Keeps unauthenticated or unverified sessions from viewing workspace UI;
 * server endpoints still enforce authorization on every request.
 */
export function AuthGate({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const pathname = usePathname();
  const router = useRouter();
  const { status, error, refresh } = useAccountRole();
  const loginHref = buildLoginHref(pathname);

  useEffect(() => {
    if (status === 'anonymous') {
      router.replace(loginHref);
    }
  }, [loginHref, router, status]);

  if (status === 'loading') {
    return (
      <AuthPageLoading
        label="Checking your session"
        message="Checking your session…"
      />
    );
  }

  if (status === 'anonymous') {
    return (
      <main className="bg-background text-foreground flex min-h-svh items-center justify-center px-5 py-10">
        <section className="bg-card w-full max-w-sm rounded-2xl border p-6 text-center shadow-sm">
          <div className="bg-primary/10 text-primary mx-auto mb-4 flex size-12 items-center justify-center rounded-full">
            <LockKeyhole className="size-5" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-semibold tracking-tight">
            Sign in required
          </h1>
          <p className="text-muted-foreground mt-2 text-sm leading-6">
            Redirecting you to the sign-in screen…
          </p>
          <Button asChild size="lg" className="mt-5 h-10 w-full rounded-lg">
            <Link href={loginHref}>Continue to sign in</Link>
          </Button>
        </section>
      </main>
    );
  }

  if (status === 'error') {
    return (
      <main className="bg-background text-foreground flex min-h-svh items-center justify-center px-5 py-10">
        <section
          className="bg-card w-full max-w-md rounded-2xl border p-6 text-center shadow-sm"
          role="alert"
        >
          <div className="bg-destructive/10 text-destructive mx-auto mb-4 flex size-12 items-center justify-center rounded-full">
            <CircleAlert className="size-5" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-semibold tracking-tight">
            We couldn&apos;t verify your session
          </h1>
          <p className="text-muted-foreground mt-2 text-sm leading-6">
            {error}
          </p>
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              className="flex-1 rounded-lg"
              onClick={() => void refresh()}
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Try again
            </Button>
            <Button asChild className="flex-1 rounded-lg">
              <Link href={loginHref}>Sign in</Link>
            </Button>
          </div>
        </section>
      </main>
    );
  }

  return children;
}
