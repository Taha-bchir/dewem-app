import { WorkspaceFeaturePage } from '@/components/workspace-feature-page';

export default function ProgressPage() {
  return (
    <WorkspaceFeaturePage
      title="Progress"
      description="Review your activity and celebrate consistent, healthy progress."
      features={['Activity trends', 'Goals and milestones']}
      allowedRoles={['member']}
    />
  );
}
