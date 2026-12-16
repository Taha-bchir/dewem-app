import { notFound } from 'next/navigation';
import {
  AdminDashboard,
  AdminSectionView,
} from '@/components/admin/admin-views';
import {
  CoachDashboard,
  MembersDirectory,
  MessagesWorkspace,
  ProgrammesList,
} from '@/components/coach/coach-views';
import { ExerciseLibrary } from '@/components/exercises/exercise-library';
import { ProfileView } from '@/components/dewem/profile-view';
import { AiChat } from '@/components/member/ai-chat';
import { CoachThread } from '@/components/member/coach-thread';
import { MemberDashboard } from '@/components/member/member-dashboard';
import { NotificationsList } from '@/components/member/notifications-list';
import { NutritionView } from '@/components/member/nutrition-view';
import { ProgressView } from '@/components/member/progress-view';
import { ProgrammeView } from '@/components/member/programme-view';
import { SubscriptionView } from '@/components/member/subscription-view';
import { WorkoutHistory } from '@/components/member/workout-history';
import { WorkspaceShell } from '@/components/shell/workspace-shell';
import {
  adminSections,
  workspaceNav,
  type AdminSection,
  type WorkspaceArea,
} from '@/lib/demo/navigation';

export function generateStaticParams() {
  const areas: WorkspaceArea[] = ['member', 'coach', 'admin'];
  return areas.flatMap((area) =>
    workspaceNav[area].map((item) => ({
      area,
      section: item.href.split('/').pop() ?? '',
    })),
  );
}

function isWorkspaceArea(area: string): area is WorkspaceArea {
  return area === 'member' || area === 'coach' || area === 'admin';
}

function isAdminSection(section: string): section is AdminSection {
  return adminSections.some((item) => item === section);
}

function WorkspacePage({
  area,
  section,
}: {
  area: WorkspaceArea;
  section: string;
}) {
  if (section === 'profile') return <ProfileView area={area} />;

  if (area === 'admin') {
    if (section === 'dashboard') return <AdminDashboard />;
    if (isAdminSection(section)) return <AdminSectionView section={section} />;
  }

  if (area === 'coach') {
    if (section === 'dashboard') return <CoachDashboard />;
    if (section === 'members') return <MembersDirectory />;
    if (section === 'programmes') return <ProgrammesList />;
    if (section === 'messages') return <MessagesWorkspace />;
  }

  if (area === 'member') {
    if (section === 'dashboard') return <MemberDashboard />;
    if (section === 'workouts') return <WorkoutHistory />;
    if (section === 'exercises') return <ExerciseLibrary />;
    if (section === 'training') return <ProgrammeView />;
    if (section === 'nutrition') return <NutritionView />;
    if (section === 'progress') return <ProgressView />;
    if (section === 'coach') return <CoachThread />;
    if (section === 'ai') return <AiChat />;
    if (section === 'subscription') return <SubscriptionView />;
    if (section === 'notifications') return <NotificationsList />;
  }

  notFound();
}

export default async function WorkspaceRoute({
  params,
}: {
  params: Promise<{ area: string; section: string }>;
}) {
  const { area, section } = await params;
  if (
    !isWorkspaceArea(area) ||
    !workspaceNav[area].some((item) => item.href === `/${area}/${section}`)
  ) {
    notFound();
  }

  return (
    <WorkspaceShell area={area}>
      <WorkspacePage area={area} section={section} />
    </WorkspaceShell>
  );
}
