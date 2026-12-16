import type { Lang } from '@/lib/i18n';

const LOCALES: Record<Lang, string> = { en: 'en-GB', fr: 'fr-FR' };

/** Dates are formatted in UTC so server and client render identical text. */
export function formatDate(
  iso: string,
  lang: Lang,
  options: Intl.DateTimeFormatOptions = {},
): string {
  return new Intl.DateTimeFormat(LOCALES[lang], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
    ...options,
  }).format(new Date(iso));
}

export function formatTime(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(LOCALES[lang], {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(iso));
}

export function formatNumber(
  value: number,
  lang: Lang,
  maximumFractionDigits = 1,
): string {
  return new Intl.NumberFormat(LOCALES[lang], { maximumFractionDigits }).format(
    value,
  );
}

export function formatSigned(value: number, lang: Lang, unit: string): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${formatNumber(value, lang)} ${unit}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
