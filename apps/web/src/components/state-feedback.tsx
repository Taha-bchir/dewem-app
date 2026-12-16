import type { LucideIcon } from 'lucide-react';
import { CircleAlert, RefreshCw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
};

/**
 * Shared empty state for lists, dashboards, and incomplete member views.
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <section
      className={cn(
        'bg-card border-border flex flex-col items-center justify-center border border-dashed px-6 py-10 text-center sm:px-8 sm:py-12',
        className,
      )}
    >
      <div className="bg-accent text-primary mb-4 flex size-12 items-center justify-center">
        <Icon className="size-6" aria-hidden="true" />
      </div>
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <p className="text-muted-foreground mt-2 max-w-md text-sm leading-6">
        {description}
      </p>
      {action ? (
        <div className="mt-6 flex flex-wrap gap-3">{action}</div>
      ) : null}
    </section>
  );
}

type ErrorStateProps = {
  title: string;
  description: string;
  onRetry?: () => void;
  retryLabel?: string;
  action?: React.ReactNode;
  className?: string;
};

/**
 * Shared recoverable error panel with optional retry and fallback actions.
 */
export function ErrorState({
  title,
  description,
  onRetry,
  retryLabel = 'Try again',
  action,
  className,
}: ErrorStateProps) {
  return (
    <section
      role="alert"
      className={cn(
        'border-destructive/25 bg-destructive/5 flex flex-col gap-4 border p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6',
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <div className="bg-destructive/10 text-destructive flex size-10 shrink-0 items-center justify-center">
          <CircleAlert className="size-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-semibold">{title}</h2>
          <p className="text-muted-foreground mt-1 text-sm leading-5">
            {description}
          </p>
        </div>
      </div>
      {onRetry || action ? (
        <div className="flex shrink-0 flex-wrap gap-2">
          {onRetry ? (
            <Button type="button" variant="outline" onClick={onRetry}>
              <RefreshCw className="size-4" aria-hidden="true" />
              {retryLabel}
            </Button>
          ) : null}
          {action}
        </div>
      ) : null}
    </section>
  );
}

type LoadingStateProps = {
  label?: string;
  rows?: number;
  className?: string;
};

/**
 * Accessible skeleton placeholder for async data views.
 */
export function LoadingState({
  label = 'Loading content',
  rows = 3,
  className,
}: LoadingStateProps) {
  return (
    <div
      className={cn('space-y-4', className)}
      role="status"
      aria-label={label}
    >
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-11 w-full" />
        </div>
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}
