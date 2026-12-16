'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { Bell, Menu, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { BrandMark } from '@/components/dewem/primitives';
import { LanguageSwitcher } from '@/components/dewem/switchers';
import { ThemeToggle } from '@/components/theme-toggle';
import { useI18n } from '@/lib/demo/session';
import { workspaceNav, type WorkspaceArea } from '@/lib/demo/navigation';
import { notifications } from '@/lib/demo/platform';
import { cn } from '@/lib/utils';

export function WorkspaceShell({
  area,
  children,
}: {
  area: WorkspaceArea;
  children: ReactNode;
}) {
  const { t } = useI18n();
  const pathname = usePathname();
  const [navigationOpen, setNavigationOpen] = useState(false);
  const items = workspaceNav[area];
  const unread =
    area === 'member' ? notifications.filter((item) => !item.read).length : 0;

  return (
    <div className="bg-background text-foreground min-h-dvh lg:flex">
      <a
        href="#main-content"
        className="focus:bg-primary focus:text-primary-foreground sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:px-3 focus:py-2"
      >
        {t.brand.skipToContent}
      </a>

      <aside
        className="border-sidebar-border bg-sidebar sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r lg:flex"
        aria-label={t.nav.workspace}
      >
        <div className="flex h-16 items-center px-6">
          <Link href="/">
            <BrandMark className="text-sm" />
          </Link>
        </div>
        <nav
          aria-label={t.nav.workspace}
          className="flex-1 overflow-y-auto px-3 py-2"
        >
          <ul className="grid gap-1">
            {items.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'focus-visible:ring-ring flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:ring-2',
                      active
                        ? 'bg-sidebar-accent text-foreground'
                        : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-foreground',
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    <span className="flex-1">{item.label(t)}</span>
                    {area === 'member' &&
                      item.href.endsWith('/notifications') &&
                      unread > 0 && (
                        <span className="bg-primary text-primary-foreground rounded-full px-2 text-xs font-semibold">
                          <span className="sr-only">
                            {t.nav.notifications}:{' '}
                          </span>
                          {unread}
                        </span>
                      )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="border-sidebar-border flex items-center justify-between gap-2 border-t p-4">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-border bg-background/90 sticky top-0 z-30 border-b backdrop-blur">
          <div className="relative flex items-center gap-3 px-3 py-3 min-[360px]:px-4 md:px-8">
            <Link
              href="/"
              className="absolute left-1/2 -translate-x-1/2 lg:hidden"
            >
              <BrandMark className="text-[11px] min-[360px]:text-xs sm:text-sm" />
            </Link>
            <Dialog.Root open={navigationOpen} onOpenChange={setNavigationOpen}>
              <Dialog.Trigger asChild>
                <button
                  type="button"
                  className="border-border text-foreground hover:bg-muted focus-visible:ring-ring inline-flex size-10 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 lg:hidden"
                  aria-label={
                    navigationOpen ? t.common.closeMenu : t.common.openMenu
                  }
                >
                  {navigationOpen ? (
                    <X className="size-5" aria-hidden="true" />
                  ) : (
                    <Menu className="size-5" aria-hidden="true" />
                  )}
                </button>
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/55 backdrop-blur-sm duration-200" />
                <Dialog.Content className="border-border bg-popover text-popover-foreground data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 fixed left-1/2 top-1/2 z-50 flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border p-4 shadow-2xl outline-none duration-200 sm:p-6">
                  <div className="mb-4 flex items-center justify-between gap-4">
                    <Dialog.Title className="text-lg font-semibold">
                      {t.nav.workspace}
                    </Dialog.Title>
                    <Dialog.Description className="sr-only">
                      {t.common.openMenu}
                    </Dialog.Description>
                    <Dialog.Close asChild>
                      <button
                        type="button"
                        className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring inline-flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2"
                        aria-label={t.common.close}
                      >
                        <X className="size-5" aria-hidden="true" />
                      </button>
                    </Dialog.Close>
                  </div>
                  <nav aria-label={t.nav.workspace}>
                    <ul
                      className={cn(
                        'grid gap-2',
                        items.length >= 6 ? 'grid-cols-2' : 'grid-cols-1',
                      )}
                    >
                      {items.map((item) => {
                        const active =
                          pathname === item.href ||
                          pathname.startsWith(`${item.href}/`);
                        const Icon = item.icon;
                        return (
                          <li key={item.href}>
                            <Dialog.Close asChild>
                              <Link
                                href={item.href}
                                aria-current={active ? 'page' : undefined}
                                className={cn(
                                  'focus-visible:ring-ring flex min-h-12 items-center gap-3 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2',
                                  active
                                    ? 'border-primary/30 bg-primary/10 text-primary'
                                    : 'border-border bg-background text-foreground hover:bg-muted',
                                )}
                              >
                                <Icon
                                  className="size-4 shrink-0"
                                  aria-hidden="true"
                                />
                                <span className="min-w-0 flex-1">
                                  {item.label(t)}
                                </span>
                                {area === 'member' &&
                                  item.href.endsWith('/notifications') &&
                                  unread > 0 && (
                                    <span className="bg-primary text-primary-foreground rounded-full px-2 text-xs font-semibold">
                                      <span className="sr-only">
                                        {t.nav.notifications}:{' '}
                                      </span>
                                      {unread}
                                    </span>
                                  )}
                              </Link>
                            </Dialog.Close>
                          </li>
                        );
                      })}
                    </ul>
                  </nav>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
            <div className="ml-auto flex items-center gap-0 min-[360px]:gap-1">
              <div className="flex items-center gap-0 min-[360px]:gap-1 lg:hidden">
                <LanguageSwitcher compact />
                <ThemeToggle className="size-8 min-[360px]:size-9 md:size-10" />
              </div>
              <div className="hidden lg:block">
                <Link
                  href={`/${area}/notifications`}
                  className="text-muted-foreground hover:bg-muted hover:text-foreground relative inline-flex size-8 items-center justify-center rounded-lg"
                  aria-label={t.nav.notifications}
                >
                  <Bell className="size-4" aria-hidden="true" />
                  {unread > 0 && (
                    <span className="bg-primary absolute right-1 top-1 size-2 rounded-full" />
                  )}
                </Link>
              </div>
            </div>
          </div>
        </header>

        <main id="main-content" className="flex-1 p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
