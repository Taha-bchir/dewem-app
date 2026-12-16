'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { HomeSections } from '@/components/public/home-sections';
import { AuthPageLoading } from '@/features/auth/auth-page-loading';
import { useAccountRole } from '@/features/authorization/account-role-provider';
import { Button } from '@/components/ui/button';

export function GuestHomeExperience() {
  const router = useRouter();
  const { status, error, refresh } = useAccountRole();

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace('/');
    }
  }, [router, status]);

  if (status === 'loading' || status === 'authenticated') {
    return <AuthPageLoading label="Loading your workspace" />;
  }

  return (
    <>
      {status === 'error' ? (
        <div
          className="border-warning/40 bg-warning/10 mx-auto mt-4 flex w-[calc(100%-2rem)] max-w-6xl flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm"
          role="status"
        >
          <span className="min-w-0 flex-1">
            Account status is temporarily unavailable. You can continue as a
            guest or try again. {error}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void refresh()}
          >
            Try again
          </Button>
        </div>
      ) : null}
      <HomeSections />
    </>
  );
}
