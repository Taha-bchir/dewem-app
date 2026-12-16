'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { BrandMark } from '@/components/dewem/primitives';
import { LanguageSwitcher } from '@/components/dewem/switchers';
import { ThemeToggle } from '@/components/theme-toggle';
import { buttonVariants } from '@/components/ui/button';
import { useI18n } from '@/lib/demo/session';
import { brand } from '@/lib/brand';
import { cn } from '@/lib/utils';

const publicLinks = [
  { href: '/about', key: 'about' },
  { href: '/pricing', key: 'pricing' },
  { href: '/coaches', key: 'coaches' },
  { href: '/exercises', key: 'exercises' },
  { href: '/splashscreen', key: 'splashScreen' },
  { href: '/', key: 'home' },
] as const;

export function PublicHeader() {
  const { t } = useI18n();
  const pathname = usePathname();
  const [navigationOpen, setNavigationOpen] = useState(false);

  return (
    <header className="border-border bg-background/90 sticky top-0 z-40 border-b backdrop-blur">
      <div className="relative mx-auto flex max-w-6xl items-center gap-4 px-3 py-3 sm:px-4 md:px-6">
        <Dialog.Root open={navigationOpen} onOpenChange={setNavigationOpen}>
          <Dialog.Trigger asChild>
            <button
              type="button"
              className="border-border text-foreground hover:bg-muted focus-visible:ring-ring inline-flex size-10 shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 md:hidden"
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
                  {t.nav.openNav}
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
              <nav aria-label="Primary">
                <ul
                  className={`grid gap-2 ${
                    publicLinks.length >= 6 ? 'grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  {publicLinks.map((link) => {
                    const active = pathname === link.href;
                    return (
                      <li key={link.href}>
                        <Dialog.Close asChild>
                          <Link
                            href={link.href}
                            aria-current={active ? 'page' : undefined}
                            className={`focus-visible:ring-ring flex min-h-12 items-center rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                              active
                                ? 'border-primary/30 bg-primary/10 text-primary'
                                : 'border-border bg-background text-foreground hover:bg-muted'
                            }`}
                          >
                            {t.nav[link.key]}
                          </Link>
                        </Dialog.Close>
                      </li>
                    );
                  })}
                  <li className="md:hidden">
                    <Dialog.Close asChild>
                      <Link
                        href="/login"
                        className="border-border bg-background text-foreground hover:bg-muted focus-visible:ring-ring flex min-h-12 items-center rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2"
                      >
                        {t.nav.login}
                      </Link>
                    </Dialog.Close>
                  </li>
                  <li className="md:hidden">
                    <Dialog.Close asChild>
                      <Link
                        href="/register"
                        className="border-border bg-background text-foreground hover:bg-muted focus-visible:ring-ring flex min-h-12 items-center rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2"
                      >
                        {t.nav.register}
                      </Link>
                    </Dialog.Close>
                  </li>
                </ul>
              </nav>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <Link
          href="/"
          aria-label={brand.name}
          className="absolute left-1/2 shrink-0 -translate-x-1/2 md:static md:translate-x-0"
        >
          <BrandMark className="text-[11px] min-[360px]:text-xs sm:text-sm" />
        </Link>
        <nav
          aria-label="Primary"
          className="hidden flex-1 items-center justify-center gap-1 md:flex"
        >
          {publicLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-muted-foreground hover:text-foreground rounded-md px-3 py-2 text-sm transition-colors"
            >
              {t.nav[link.key]}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-0 min-[360px]:gap-1 md:gap-2">
          <LanguageSwitcher compact />
          <ThemeToggle className="size-8 min-[360px]:size-9 md:size-10" />
          <Link
            href="/login"
            className={cn(
              buttonVariants({ variant: 'outline', size: 'sm' }),
              'hidden md:inline-flex',
            )}
          >
            {t.nav.login}
          </Link>
          <Link
            href="/register"
            className={cn(
              buttonVariants({ size: 'sm' }),
              'hidden md:inline-flex',
            )}
          >
            {t.nav.register}
          </Link>
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  const { t, lang } = useI18n();
  return (
    <footer className="border-border bg-background border-t">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 md:grid-cols-[2fr_1fr_1fr] md:px-6">
        <div className="grid gap-2">
          <BrandMark className="text-sm" />
          <p className="text-muted-foreground max-w-sm text-sm leading-relaxed">
            {brand.positioning[lang]}
          </p>
          <p className="text-subtle text-xs">{t.common.demoNotice}</p>
        </div>
        <nav aria-label="Footer" className="grid content-start gap-2 text-sm">
          {publicLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-muted-foreground hover:text-foreground"
            >
              {t.nav[link.key]}
            </Link>
          ))}
        </nav>
        <div className="grid content-start gap-2 text-sm">
          <Link
            href="/"
            className="text-muted-foreground hover:text-foreground"
          >
            {t.nav.home}
          </Link>
          <a
            href={`mailto:${brand.supportEmail}`}
            className="text-muted-foreground hover:text-foreground"
          >
            {brand.supportEmail}
          </a>
        </div>
      </div>
    </footer>
  );
}
