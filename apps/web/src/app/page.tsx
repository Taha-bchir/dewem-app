import { WorkspaceShell } from '@/components/workspace-shell';

export default function HomePage() {
  return (
    <WorkspaceShell>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 p-4 sm:p-6 lg:p-8">
        <section className="space-y-2">
          <p className="text-primary text-sm font-medium">Your workspace</p>
          <h1 className="text-3xl font-semibold tracking-tight">
            Welcome to Dewem
          </h1>
          <p className="text-muted-foreground max-w-2xl">
            Your training, nutrition, and progress tools will live here. Choose
            a section from the navigation to get started.
          </p>
        </section>
        <section className="bg-card rounded-2xl border p-6 shadow-sm sm:p-8">
          <p className="text-muted-foreground text-sm font-medium">
            Your next step
          </p>
          <h2 className="mt-2 text-xl font-semibold">
            Build a routine that fits you
          </h2>
          <p className="text-muted-foreground mt-2 max-w-xl text-sm leading-6">
            The team is preparing personalized training features. Use the Train
            tab to explore the section planned for your workouts.
          </p>
        </section>
      </main>
    </WorkspaceShell>
  );
}
