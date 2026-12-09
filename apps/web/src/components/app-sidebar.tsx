'use client';

import type { ComponentProps } from 'react';
import Link from 'next/link';
import { LogOut } from 'lucide-react';

import { DawemLogo, DawemMark } from '@/components/dawem-logo';
import { NavMain } from '@/components/nav-main';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar';
import { useAccountRole } from '@/features/authorization/account-role-provider';
import { getVisibleWorkspaceNavigation } from '@/lib/workspace-navigation';

type AppSidebarProps = ComponentProps<typeof Sidebar> & {
  onSignOutAllDevices?: () => void;
  isSigningOut?: boolean;
};

export function AppSidebar({
  onSignOutAllDevices,
  isSigningOut = false,
  ...props
}: AppSidebarProps) {
  const { roles, session } = useAccountRole();
  const displayName = session?.profile?.displayName?.trim() || null;
  const email = session?.user.email ?? null;

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/" aria-label="DAWEM home">
                <DawemMark className="hidden size-7 group-data-[collapsible=icon]:block" />
                <DawemLogo className="h-8 w-auto group-data-[collapsible=icon]:hidden" />
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain label="Menu" items={getVisibleWorkspaceNavigation(roles)} />
      </SidebarContent>
      <SidebarFooter>
        {session ? (
          <div className="space-y-1.5 px-2 py-2 group-data-[collapsible=icon]:hidden">
            <div className="min-w-0">
              <p className="text-sidebar-foreground truncate text-xs font-medium">
                {displayName ?? email ?? 'Signed-in account'}
              </p>
              {displayName && email ? (
                <p className="text-muted-foreground truncate text-[11px]">
                  {email}
                </p>
              ) : null}
            </div>
            {onSignOutAllDevices ? (
              <button
                type="button"
                onClick={onSignOutAllDevices}
                disabled={isSigningOut}
                className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-[11px] font-medium transition-colors disabled:opacity-50"
              >
                <LogOut className="size-3" aria-hidden="true" />
                <span>Sign out all devices</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
