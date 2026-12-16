import {
  Bell,
  BookOpen,
  ClipboardList,
  CreditCard,
  Dumbbell,
  FileText,
  LayoutDashboard,
  Megaphone,
  MessageCircle,
  ScrollText,
  Sparkles,
  TrendingUp,
  UserCheck,
  UserRound,
  Users,
  Utensils,
  type LucideIcon,
} from 'lucide-react';
import type { Dictionary } from '@/lib/i18n/en';

export type WorkspaceArea = 'member' | 'coach' | 'admin';

export interface NavItem {
  href: string;
  label: (t: Dictionary) => string;
  icon: LucideIcon;
}

export const adminSections = [
  'members',
  'coaches',
  'applications',
  'exercises',
  'programmes',
  'subscriptions',
  'announcements',
  'audit',
] as const;

export type AdminSection = (typeof adminSections)[number];

export const workspaceNav: Record<WorkspaceArea, NavItem[]> = {
  member: [
    {
      href: '/member/dashboard',
      label: (t) => t.nav.dashboard,
      icon: LayoutDashboard,
    },
    { href: '/member/workouts', label: (t) => t.nav.workouts, icon: Dumbbell },
    {
      href: '/member/exercises',
      label: (t) => t.nav.exerciseLibrary,
      icon: BookOpen,
    },
    { href: '/member/training', label: (t) => t.nav.training, icon: FileText },
    {
      href: '/member/nutrition',
      label: (t) => t.nav.nutrition,
      icon: Utensils,
    },
    {
      href: '/member/progress',
      label: (t) => t.nav.progress,
      icon: TrendingUp,
    },
    { href: '/member/coach', label: (t) => t.nav.coach, icon: UserCheck },
    { href: '/member/ai', label: (t) => t.nav.ai, icon: Sparkles },
    {
      href: '/member/subscription',
      label: (t) => t.nav.subscription,
      icon: CreditCard,
    },
    {
      href: '/member/notifications',
      label: (t) => t.nav.notifications,
      icon: Bell,
    },
    { href: '/member/profile', label: (t) => t.nav.profile, icon: UserRound },
  ],
  coach: [
    {
      href: '/coach/dashboard',
      label: (t) => t.nav.dashboard,
      icon: LayoutDashboard,
    },
    { href: '/coach/members', label: (t) => t.nav.members, icon: Users },
    {
      href: '/coach/programmes',
      label: (t) => t.nav.programmes,
      icon: FileText,
    },
    {
      href: '/coach/messages',
      label: (t) => t.nav.messages,
      icon: MessageCircle,
    },
    { href: '/coach/profile', label: (t) => t.nav.profile, icon: UserRound },
  ],
  admin: [
    {
      href: '/admin/dashboard',
      label: (t) => t.nav.dashboard,
      icon: LayoutDashboard,
    },
    { href: '/admin/members', label: (t) => t.nav.members, icon: Users },
    {
      href: '/admin/coaches',
      label: (t) => t.nav.coachesAdmin,
      icon: UserCheck,
    },
    {
      href: '/admin/applications',
      label: (t) => t.nav.applications,
      icon: ClipboardList,
    },
    {
      href: '/admin/exercises',
      label: (t) => t.nav.exercisesAdmin,
      icon: Dumbbell,
    },
    {
      href: '/admin/programmes',
      label: (t) => t.nav.programmesAdmin,
      icon: FileText,
    },
    {
      href: '/admin/subscriptions',
      label: (t) => t.nav.subscriptions,
      icon: CreditCard,
    },
    {
      href: '/admin/announcements',
      label: (t) => t.nav.announcements,
      icon: Megaphone,
    },
    { href: '/admin/audit', label: (t) => t.nav.auditLogs, icon: ScrollText },
    { href: '/admin/profile', label: (t) => t.nav.profile, icon: UserRound },
  ],
};
