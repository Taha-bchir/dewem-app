import { DawemMark } from '@/components/dawem-logo';

export function AuthPageLoading({
  label = 'Loading',
  message,
}: {
  label?: string;
  message?: string;
}) {
  return (
    <main
      className="fithub-root flex min-h-svh flex-col items-center justify-center gap-4 px-5"
      role="status"
    >
      <div className="flex size-14 animate-pulse items-center justify-center rounded-2xl border border-[#C35439]/25 bg-[#C35439]/12">
        <DawemMark className="size-8" />
      </div>
      {message ? (
        <p className="font-inter-tight text-sm text-[var(--fh-text-secondary)]">
          {message}
        </p>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </main>
  );
}
