import { WorkspaceShell } from '@/components/workspace-shell';
import { RoleGate } from '@/features/authorization/role-gate';
import type { AppRole } from '@dewem/validators';

type WorkspaceFeaturePageProps = {
  title: string;
  description: string;
  features: string[];
  allowedRoles?: readonly AppRole[];
};

export function WorkspaceFeaturePage({
  title,
  description,
  features,
  allowedRoles,
}: WorkspaceFeaturePageProps) {
  return (
    <WorkspaceShell>
      {allowedRoles ? (
        <RoleGate allowedRoles={allowedRoles}>
          <FeatureContent
            title={title}
            description={description}
            features={features}
          />
        </RoleGate>
      ) : (
        <FeatureContent
          title={title}
          description={description}
          features={features}
        />
      )}
    </WorkspaceShell>
  );
}

function FeatureContent({
  title,
  description,
  features,
}: Omit<WorkspaceFeaturePageProps, 'allowedRoles'>) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 p-4 sm:p-6 lg:p-8">
      <section className="space-y-2">
        <p className="text-primary text-sm font-medium">Dewem workspace</p>
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="text-muted-foreground max-w-2xl">{description}</p>
      </section>
      <section className="grid gap-4 sm:grid-cols-2">
        {features.map((feature) => (
          <article
            key={feature}
            className="bg-card rounded-xl border p-5 shadow-sm"
          >
            <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-1 text-xs font-medium">
              Coming soon
            </span>
            <h2 className="mt-4 font-semibold">{feature}</h2>
            <p className="text-muted-foreground mt-2 text-sm leading-6">
              This area is ready for the team to build. Product data and actions
              will be connected when the related API is available.
            </p>
          </article>
        ))}
      </section>
    </main>
  );
}
