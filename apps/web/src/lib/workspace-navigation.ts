import {
  ChartNoAxesColumnIncreasing,
  Dumbbell,
  House,
  UserRound,
  Utensils,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { AppRole } from '@dewem/validators';

export type WorkspaceNavigationItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  allowedRoles?: readonly AppRole[];
};

export const workspaceNavigation: readonly WorkspaceNavigationItem[] = [
  { label: 'Home', href: '/', icon: House },
  { label: 'Train', href: '/train', icon: Dumbbell },
  { label: 'Nutrition', href: '/nutrition', icon: Utensils },
  {
    label: 'Progress',
    href: '/progress',
    icon: ChartNoAxesColumnIncreasing,
  },
  { label: 'Profile', href: '/profile', icon: UserRound },
];

export function getVisibleWorkspaceNavigation(
  roles: readonly AppRole[],
): readonly (typeof workspaceNavigation)[number][] {
  return workspaceNavigation.filter(
    (item) =>
      !item.allowedRoles ||
      item.allowedRoles.some((role) => roles.includes(role)),
  );
}
