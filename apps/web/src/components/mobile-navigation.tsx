'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { useAccountRole } from '@/features/authorization/account-role-provider';
import { getVisibleWorkspaceNavigation } from '@/lib/workspace-navigation';
import { cn } from '@/lib/utils';

export function MobileNavigation() {
  const pathname = usePathname();
  const { roles } = useAccountRole();
  const navigation = getVisibleWorkspaceNavigation(roles);

  return (
    <nav
      aria-label="Main navigation"
      className="bg-background/95 border-border fixed inset-x-0 bottom-0 z-40 border-t px-1 pb-[max(env(safe-area-inset-bottom),0.35rem)] pt-0 backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto flex max-w-xl">
        {navigation.map(({ href, icon: Icon, label }) => {
          const isActive = pathname === href;

          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'focus-visible:outline-ring relative flex min-h-14 flex-col items-center justify-center gap-1 px-1 pt-1.5 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2',
                  isActive
                    ? 'text-primary font-semibold'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'bg-primary absolute inset-x-3 top-0 h-0.5 transition-transform duration-200',
                    isActive ? 'scale-x-100' : 'scale-x-0',
                  )}
                />
                <Icon aria-hidden="true" className="size-4" />
                <span>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
