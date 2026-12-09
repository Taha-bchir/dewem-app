import { DawemMark } from '@/components/dawem-logo';

export function AuthPageLoading({ label = 'Loading' }: { label?: string }) {
  return (
    <main className="bg-background text-foreground flex min-h-svh items-center justify-center">
      <div className="bg-primary/10 border-primary/20 flex size-14 animate-pulse items-center justify-center rounded-2xl border">
        <DawemMark className="size-8" />
      </div>
      <span className="sr-only">{label}</span>
    </main>
  );
}
