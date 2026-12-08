'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { useAccountRole } from '@/features/authorization/account-role-provider';
import { getVisibleWorkspaceNavigation } from '@/lib/workspace-navigation';

export function MobileNavigation() {
  const pathname = usePathname();
  const { roles } = useAccountRole();
  const navigation = getVisibleWorkspaceNavigation(roles);

  return (
    <nav
      aria-label="Main navigation"
      className="bg-background/95 supports-backdrop-filter:bg-background/80 fixed inset-x-0 bottom-0 z-40 border-t px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 shadow-[0_-8px_24px_-20px_var(--foreground)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex max-w-xl">
        {navigation.map(({ href, icon: Icon, label }) => {
          const isActive = pathname === href;

          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={isActive ? 'page' : undefined}
                className={`focus-visible:outline-ring flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  isActive
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon aria-hidden="true" className="size-5" />
                <span>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
