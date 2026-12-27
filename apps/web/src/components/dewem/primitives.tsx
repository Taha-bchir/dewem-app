'use client';

import { useI18n } from '@/lib/demo/session';
import { brand } from '@/lib/brand';
import { cn } from '@/lib/utils';

export {
  Badge,
  EmptyState,
  Field,
  PageHeader,
  Panel,
  ProgressBar,
  StatTile,
  type BadgeTone,
} from '@dewem/ui';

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
