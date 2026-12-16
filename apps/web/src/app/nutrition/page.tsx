import { WorkspaceFeaturePage } from '@/components/workspace-feature-page';

export default function NutritionPage() {
  return (
    <WorkspaceFeaturePage
      title="Nutrition"
      description="Build healthy eating habits and keep nutrition information in one place."
      features={['Meal journal', 'Nutrition overview']}
      allowedRoles={['member']}
    />
  );
}
