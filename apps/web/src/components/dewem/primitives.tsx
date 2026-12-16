'use client';

import { useId, type ReactNode } from 'react';
import { useI18n } from '@/lib/demo/session';
import { brand } from '@/lib/brand';
import { clamp } from '@/lib/format';
import { cn } from '@/lib/utils';

export const inputClassName =
  'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground placeholder:text-subtle outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50';

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'text-foreground font-semibold tracking-[0.24em]',
        className,
      )}
      aria-label={brand.name}
    >
      {brand.name}
    </span>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="border-border flex flex-col gap-4 border-b pb-6 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-primary text-xs font-semibold uppercase tracking-widest">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-1 text-balance text-2xl font-semibold tracking-tight md:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="text-muted-foreground mt-2 max-w-2xl text-pretty leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={title ? headingId : undefined}
      className={cn('border-border bg-card rounded-2xl border p-5', className)}
    >
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h2 id={headingId} className="text-base font-semibold">
                {title}
              </h2>
            )}
            {description && (
              <p className="text-muted-foreground mt-1 text-sm leading-relaxed">
                {description}
              </p>
            )}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatTile({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <div className="border-border bg-card rounded-xl border p-4">
      <p className="text-muted-foreground text-sm">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="text-subtle mt-1 text-xs">{hint}</p>}
    </div>
  );
}

export function ProgressBar({
  value,
  label,
}: {
  value: number;
  label: string;
}) {
  const safe = clamp(Math.round(value), 0, 100);
  return (
    <div className="grid gap-1.5">
      <div className="text-muted-foreground flex items-center justify-between text-xs">
        <span>{label}</span>
        <span className="tabular-nums">{safe}%</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={safe}
        aria-valuemin={0}
        aria-valuemax={100}
        className="bg-muted h-2 overflow-hidden rounded-full"
      >
        <div
          className="bg-primary h-full rounded-full transition-[width] duration-500"
          style={{ width: `${safe}%` }}
        />
      </div>
    </div>
  );
}

type BadgeTone =
  'neutral' | 'primary' | 'success' | 'warning' | 'error' | 'info';

const badgeTones: Record<BadgeTone, string> = {
  neutral: 'border-border bg-muted text-muted-foreground',
  primary: 'border-primary/40 bg-primary/10 text-foreground',
  success: 'border-success/40 bg-success/10 text-success',
  warning: 'border-warning/40 bg-warning/10 text-warning',
  error: 'border-error/40 bg-error/10 text-error',
  info: 'border-chart-2/40 bg-chart-2/10 text-foreground',
};

export function Badge({
  tone = 'neutral',
  children,
}: {
  tone?: BadgeTone;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
        badgeTones[tone],
      )}
    >
      {children}
    </span>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="border-border grid place-items-center gap-2 rounded-xl border border-dashed p-8 text-center">
      <p className="font-medium">{title}</p>
      {body && (
        <p className="text-muted-foreground max-w-md text-sm leading-relaxed">
          {body}
        </p>
      )}
      {action}
    </div>
  );
}

export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && (
        <p
          id={hintId}
          className="text-muted-foreground text-xs leading-relaxed"
        >
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-error text-sm">
          {error}
        </p>
      )}
    </div>
  );
}

export function DemoNotice() {
  const { t } = useI18n();
  return (
    <p
      role="note"
      className="border-warning/40 bg-warning/10 text-foreground rounded-lg border px-4 py-2.5 text-sm leading-relaxed"
    >
      <span className="text-warning mr-2 font-semibold">
        {t.common.demoMode}
      </span>
      {t.common.demoNotice}
    </p>
  );
}
