import { en, type Dictionary } from './en';
import { fr } from './fr';

export type Lang = 'en' | 'fr';

export const LANGUAGES: readonly Lang[] = ['en', 'fr'];

export const dictionaries: Record<Lang, Dictionary> = { en, fr };

export function isLang(value: unknown): value is Lang {
  return (
    typeof value === 'string' &&
    (LANGUAGES as readonly string[]).includes(value)
  );
}

export type Localized = { en: string; fr: string };

export function localize(text: Localized, lang: Lang): string {
  return text[lang];
}
