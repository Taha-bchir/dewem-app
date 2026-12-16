'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';

import { cn } from '@/lib/utils';

/**
 * Compact circular light/dark mode toggle matching Fithub's 45px pill geometry.
 */
export function FithubThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const isDark = mounted && resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'relative flex size-[45px] shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#E4E4E4] bg-[#F2F2F2] text-[#000000] transition-colors duration-200 hover:bg-[#E7E7E7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C35439] dark:border-white/12 dark:bg-[#1F1F26] dark:text-[#F5F5F7] dark:hover:bg-[#2A2A34]',
        className,
      )}
    >
      {mounted ? (
        isDark ? (
          <Sun className="size-[18px]" aria-hidden="true" />
        ) : (
          <Moon className="size-[18px]" aria-hidden="true" />
        )
      ) : (
        <Moon className="size-[18px] opacity-60" aria-hidden="true" />
      )}
    </button>
  );
}
