'use client';

import type { ComponentProps } from 'react';
import { Activity } from 'lucide-react';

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

export function AppSidebar({ ...props }: ComponentProps<typeof Sidebar>) {
  const { roles } = useAccountRole();

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <a href="/">
                <div className="bg-sidebar-primary text-sidebar-primary-foreground flex size-8 items-center justify-center rounded-lg">
                  <Activity className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">Dewem</span>
                  <span className="truncate text-xs">Gym Workout App</span>
                </div>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain label="Menu" items={getVisibleWorkspaceNavigation(roles)} />
      </SidebarContent>
      <SidebarFooter>
        <p className="text-muted-foreground px-2 py-2 text-xs">
          Shared team template
        </p>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
