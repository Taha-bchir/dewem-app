import { WorkspaceFeaturePage } from '@/components/workspace-feature-page';

export default function TrainPage() {
  return (
    <WorkspaceFeaturePage
      title="Train"
      description="Explore exercises and programs, then keep your workouts organized."
      features={['Exercise library', 'Training programs', 'Workout history']}
      allowedRoles={['member']}
    />
  );
}
