'use client';

import { LANGUAGES, type Lang } from '@/lib/i18n';
import { useDemoRole, useI18n } from '@/lib/demo/session';
import type { Role } from '@/lib/demo/types';
import { cn } from '@/lib/utils';
import { inputClassName } from './primitives';

const LANGUAGE_LABELS: Record<Lang, string> = { en: 'English', fr: 'Français' };

export function LanguageSwitcher({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const { lang, setLanguage, t } = useI18n();
  return (
    <div
      role="group"
      aria-label={t.common.language}
      className={cn(
        'border-border bg-card inline-flex h-10 items-center rounded-lg border p-0.5',
        compact && 'h-8 min-[360px]:h-9',
        className,
      )}
    >
      {LANGUAGES.map((code) => {
        const active = code === lang;
        return (
          <button
            key={code}
            type="button"
            aria-pressed={active}
            lang={code}
            onClick={() => setLanguage(code)}
            aria-label={LANGUAGE_LABELS[code]}
            className={cn(
              compact
                ? 'focus-visible:ring-ring h-7 min-w-7 rounded-md px-1 text-xs font-semibold uppercase transition-colors focus-visible:ring-2 min-[360px]:h-9 min-[360px]:min-w-8 min-[360px]:px-1.5'
                : 'focus-visible:ring-ring h-9 min-w-9 rounded-md px-2.5 text-xs font-semibold uppercase transition-colors focus-visible:ring-2',
              active
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {code}
          </button>
        );
      })}
    </div>
  );
}

const ROLE_ORDER: Role[] = ['guest', 'member', 'coach', 'admin'];

export function RoleSwitcher({ className }: { className?: string }) {
  const { role, setRole } = useDemoRole();
  const { t } = useI18n();
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <label htmlFor="demo-role" className="sr-only">
        {t.common.switchRole}
      </label>
      <select
        id="demo-role"
        value={role}
        onChange={(event) => setRole(event.target.value as Role)}
        className={cn(inputClassName, 'h-8 w-auto py-0 pr-8 text-xs')}
      >
        {ROLE_ORDER.map((option) => (
          <option key={option} value={option}>
            {t.roles[option]}
          </option>
        ))}
      </select>
    </div>
  );
}
