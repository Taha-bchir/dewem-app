import { WorkspaceFeaturePage } from '@/components/workspace-feature-page';

export default function ProfilePage() {
  return (
    <WorkspaceFeaturePage
      title="Profile"
      description="Manage your personal information, preferences, and account settings."
      features={['Personal details', 'Preferences and privacy']}
    />
  );
}
