'use client';

import { usePathname } from 'next/navigation';

import { AppSidebar } from '@/components/app-sidebar';
import { MobileNavigation } from '@/components/mobile-navigation';
import { ThemeToggle } from '@/components/theme-toggle';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from '@/components/ui/breadcrumb';
import { Separator } from '@/components/ui/separator';
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import {
  getRoleLabel,
  useAccountRole,
} from '@/features/authorization/account-role-provider';
import { workspaceNavigation } from '@/lib/workspace-navigation';

export function WorkspaceShell({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const pathname = usePathname();
  const { status, roles, error, refresh } = useAccountRole();
  const currentPage = workspaceNavigation.find(
    (item) => item.href === pathname,
  );
  const roleLabel = roles.map(getRoleLabel).join(', ');

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="bg-background/95 flex h-16 shrink-0 items-center justify-between gap-2 border-b px-4">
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
                  <BreadcrumbPage>
                    {currentPage?.label ?? 'Dewem'}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <div className="flex items-center gap-2">
            {status === 'authenticated' && (
              <span className="bg-muted text-muted-foreground rounded-full px-3 py-1.5 text-xs font-medium">
                {roleLabel || 'Role unavailable'}
              </span>
            )}
            {status === 'error' && (
              <button
                type="button"
                onClick={() => void refresh()}
                title={error}
                className="text-destructive text-xs font-medium"
              >
                Couldn&apos;t verify role · Retry
              </button>
            )}
            <ThemeToggle />
          </div>
        </header>
        <div className="min-h-0 flex-1 pb-20 md:pb-0">{children}</div>
      </SidebarInset>
      <MobileNavigation />
    </SidebarProvider>
  );
}
