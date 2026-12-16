import { WorkspaceShell } from '@/components/workspace-shell';
import { RoutinePlayerExperience } from '@/features/routines/routine-player-experience';

export default async function StartRoutinePage({
  params,
}: Readonly<{
  params: Promise<{ routineId: string }>;
}>) {
  const { routineId } = await params;

  return (
    <WorkspaceShell>
      <RoutinePlayerExperience routineId={routineId} />
    </WorkspaceShell>
  );
}
