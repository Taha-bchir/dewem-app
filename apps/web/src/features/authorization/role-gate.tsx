'use client';

import Link from 'next/link';
import type { AppRole } from '@dewem/validators';
import { Button } from '@/components/ui/button';
import { useAccountRole } from './account-role-provider';

/** Presentation guard only; protected API actions must still be authorized server-side. */
export function RoleGate({
  allowedRoles,
  children,
}: Readonly<{
  allowedRoles: readonly AppRole[];
  children: React.ReactNode;
}>) {
  const { status, error, hasAnyRole, refresh } = useAccountRole();

  if (status === 'loading') {
    return (
      <div className="text-muted-foreground p-6 text-sm" role="status">
        Checking your account permissions…
      </div>
    );
  }

  if (status === 'error') {
    return (
      <section
        className="border-destructive/25 bg-destructive/5 m-4 rounded-xl border p-5"
        role="alert"
      >
        <h1 className="font-semibold">We couldn&apos;t verify your access</h1>
        <p className="text-muted-foreground mt-2 text-sm">{error}</p>
        <Button
          type="button"
          variant="outline"
          className="mt-4"
          onClick={() => void refresh()}
        >
          Try again
        </Button>
      </section>
    );
  }

  if (status !== 'authenticated' || !hasAnyRole(allowedRoles)) {
    return (
      <section
        className="bg-card m-4 rounded-xl border p-6"
        role="alert"
        aria-labelledby="access-denied-title"
      >
        <h1 id="access-denied-title" className="font-semibold">
          You don&apos;t have access to this page
        </h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Sign in with an account that has permission to continue.
        </p>
        {status === 'anonymous' ? (
          <Button asChild size="sm" className="mt-4">
            <Link href="/login">Sign in</Link>
          </Button>
        ) : null}
      </section>
    );
  }

  return children;
}
