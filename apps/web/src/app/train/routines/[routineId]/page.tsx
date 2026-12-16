import { WorkspaceShell } from '@/components/workspace-shell';
import { RoutineDetailExperience } from '@/features/routines/routine-detail-experience';

export default async function RoutineDetailPage({
  params,
}: Readonly<{
  params: Promise<{ routineId: string }>;
}>) {
  const { routineId } = await params;

  return (
    <WorkspaceShell>
      <RoutineDetailExperience routineId={routineId} />
    </WorkspaceShell>
  );
}
