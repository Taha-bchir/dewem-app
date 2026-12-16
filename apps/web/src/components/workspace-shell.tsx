'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { CircleAlert, LogOut } from 'lucide-react';

import { AppSidebar } from '@/components/app-sidebar';
import { MobileNavigation } from '@/components/mobile-navigation';
import { PrecisionReticle } from '@/components/precision-motion';
import { ThemeToggle } from '@/components/theme-toggle';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { signOut } from '@/features/auth/auth-api';
import { ApiClientError } from '@/lib/api-request';
import { AuthGate } from '@/features/authorization/auth-gate';
import {
  getRoleLabel,
  useAccountRole,
} from '@/features/authorization/account-role-provider';
import { workspaceNavigation } from '@/lib/workspace-navigation';

function AuthenticatedWorkspaceShell({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <WorkspaceShellContent>{children}</WorkspaceShellContent>;
}

function WorkspaceShellContent({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const pathname = usePathname();
  const router = useRouter();
  const { roles, clear } = useAccountRole();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const currentPage = workspaceNavigation.find(
    (item) =>
      item.href === pathname ||
      (item.href !== '/' && pathname.startsWith(`${item.href}/`)),
  );
  const roleLabel = roles.map(getRoleLabel).join(', ');

  async function handleSignOut(everywhere = false) {
    setIsSigningOut(true);
    setSignOutError(null);
    try {
      await signOut(everywhere);
      clear();
      router.replace('/');
      router.refresh();
    } catch (error) {
      setSignOutError(
        error instanceof ApiClientError
          ? error.message
          : 'Could not reach the server to sign out. Please try again.',
      );
      setIsSigningOut(false);
    }
  }

  return (
    <SidebarProvider className="bg-precision-grid relative">
      <PrecisionReticle />
      <AppSidebar
        onSignOutAllDevices={() => void handleSignOut(true)}
        isSigningOut={isSigningOut}
      />
      <SidebarInset className="bg-transparent">
        <header className="bg-background/90 border-border sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-2 border-b px-4 backdrop-blur-md">
          <div className="flex min-w-0 items-center gap-2">
            <SidebarTrigger
              className="-ml-1 hidden md:inline-flex"
              aria-label="Toggle sidebar"
            />
            <Separator
              orientation="vertical"
              className="mr-2 hidden data-[orientation=vertical]:h-4 md:block"
            />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbPage className="font-mono text-xs uppercase tracking-[0.14em]">
                    {currentPage?.label ?? 'DAWEM'}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <div className="flex items-center gap-2">
            <span className="border-border bg-card text-muted-foreground inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em]">
              <span className="bg-primary size-1.5 rounded-full" />
              {roleLabel || 'Role unavailable'}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void handleSignOut(false)}
              disabled={isSigningOut}
              aria-label="Sign out"
              className="font-mono text-[11px] uppercase tracking-wider"
            >
              <LogOut aria-hidden="true" />
              <span className="hidden sm:inline">
                {isSigningOut ? 'Signing out…' : 'Sign out'}
              </span>
            </Button>
            <ThemeToggle />
          </div>
        </header>

        {signOutError ? (
          <div
            role="alert"
            className="border-destructive/25 bg-destructive/10 text-destructive mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 border px-4 py-3 text-sm sm:mx-6"
          >
            <div className="flex items-center gap-2">
              <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
              <span>{signOutError}</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSigningOut}
              onClick={() => void handleSignOut(false)}
            >
              Try again
            </Button>
          </div>
        ) : null}

        <div
          key={pathname}
          className="animate-precision-enter min-h-0 flex-1 pb-20 md:pb-0"
        >
          {children}
        </div>
      </SidebarInset>
      <MobileNavigation />
    </SidebarProvider>
  );
}

export function WorkspaceShell({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <AuthGate>
      <AuthenticatedWorkspaceShell>{children}</AuthenticatedWorkspaceShell>
    </AuthGate>
  );
}
