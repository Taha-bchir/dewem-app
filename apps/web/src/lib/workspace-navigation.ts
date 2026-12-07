import {
  ChartNoAxesColumnIncreasing,
  Dumbbell,
  House,
  UserRound,
  Utensils,
} from 'lucide-react';

export const workspaceNavigation = [
  { label: 'Home', href: '/', icon: House },
  { label: 'Train', href: '/train', icon: Dumbbell },
  { label: 'Nutrition', href: '/nutrition', icon: Utensils },
  {
    label: 'Progress',
    href: '/progress',
    icon: ChartNoAxesColumnIncreasing,
  },
  { label: 'Profile', href: '/profile', icon: UserRound },
] as const;
