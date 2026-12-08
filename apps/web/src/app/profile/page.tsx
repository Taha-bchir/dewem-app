import { ProfileExperience } from '@/features/profile/profile-experience';
import { WorkspaceShell } from '@/components/workspace-shell';

export default function ProfilePage() {
  return (
    <WorkspaceShell>
      <ProfileExperience />
    </WorkspaceShell>
  );
}
