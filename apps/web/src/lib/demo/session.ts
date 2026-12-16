'use client';

import { useCallback } from 'react';
import useSWR from 'swr';
import { dictionaries, isLang, type Lang } from '@/lib/i18n';
import type { Role } from './types';

const LANGUAGE_KEY = 'dewem:language';
const ROLE_KEY = 'dewem:demo-role';
const ROLES: readonly Role[] = ['guest', 'member', 'coach', 'admin'];

function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage is unavailable (private mode, blocked cookies): keep the choice in memory only.
  }
}

async function readLanguage(): Promise<Lang> {
  const stored = readStored(LANGUAGE_KEY);
  return isLang(stored) ? stored : 'en';
}

async function readRole(): Promise<Role> {
  const stored = readStored(ROLE_KEY);
  return ROLES.includes(stored as Role) ? (stored as Role) : 'guest';
}

export function useLanguage() {
  const { data, mutate } = useSWR<Lang>(LANGUAGE_KEY, readLanguage, {
    fallbackData: 'en',
    revalidateOnFocus: false,
  });
  const setLanguage = useCallback(
    (next: Lang) => {
      writeStored(LANGUAGE_KEY, next);
      void mutate(next, { revalidate: false });
    },
    [mutate],
  );
  return { language: data ?? 'en', setLanguage };
}

export function useI18n() {
  const { language, setLanguage } = useLanguage();
  return { lang: language, t: dictionaries[language], setLanguage };
}

/** Demo role used to preview each workspace. Real authorization is not connected in this build. */
export function useDemoRole() {
  const { data, mutate } = useSWR<Role>(ROLE_KEY, readRole, {
    fallbackData: 'guest',
    revalidateOnFocus: false,
  });
  const setRole = useCallback(
    (next: Role) => {
      writeStored(ROLE_KEY, next);
      void mutate(next, { revalidate: false });
    },
    [mutate],
  );
  return { role: data ?? 'guest', setRole };
}
