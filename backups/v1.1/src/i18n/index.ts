import { useEffect, useState } from 'react';
import { es, type TranslationKey } from './es';
import { en } from './en';

export type Locale = 'es' | 'en';
export type { TranslationKey };

export const DICTS: Record<Locale, Record<TranslationKey, string>> = {
  es,
  en,
};

let currentLocale: Locale = 'es';
const listeners = new Set<(locale: Locale) => void>();

export function getLocale(): Locale {
  return currentLocale;
}

export function setLocale(next: Locale): void {
  const normalized: Locale = next === 'en' ? 'en' : 'es';
  if (normalized === currentLocale) return;
  currentLocale = normalized;
  if (typeof document !== 'undefined') {
    document.documentElement.lang = normalized;
  }
  for (const cb of listeners) {
    cb(normalized);
  }
}

export function subscribeLocale(listener: (locale: Locale) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function t(
  key: TranslationKey,
  params?: Record<string, string | number>,
  localeOverride?: Locale
): string {
  const loc = localeOverride ?? currentLocale;
  const template = DICTS[loc]?.[key] ?? DICTS.es[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, token: string) =>
    params[token] !== undefined ? String(params[token]) : `{${token}}`
  );
}

export function getIntlLocale(localeOverride?: Locale): string {
  return (localeOverride ?? currentLocale) === 'en' ? 'en-US' : 'es-ES';
}

export function formatNumber(
  value: number,
  options?: Intl.NumberFormatOptions,
  localeOverride?: Locale
): string {
  return new Intl.NumberFormat(getIntlLocale(localeOverride), options).format(value);
}

export function formatCurrency(
  value: number,
  localeOverride?: Locale
): string {
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(Math.round(value));
  return `${sign}$${formatNumber(abs, undefined, localeOverride)}`;
}

export function formatDate(
  timestamp: number | Date,
  options: Intl.DateTimeFormatOptions = {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  },
  localeOverride?: Locale
): string {
  const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
  return new Intl.DateTimeFormat(getIntlLocale(localeOverride), options).format(date);
}

export function useI18n(): {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatCurrency: (value: number) => string;
  formatDate: (timestamp: number | Date, options?: Intl.DateTimeFormatOptions) => string;
} {
  const [locale, setLoc] = useState<Locale>(currentLocale);

  useEffect(() => {
    setLoc(currentLocale);
    return subscribeLocale((next) => setLoc(next));
  }, []);

  return {
    locale,
    setLocale,
    t: (key, params) => t(key, params, locale),
    formatNumber: (value, options) => formatNumber(value, options, locale),
    formatCurrency: (value) => formatCurrency(value, locale),
    formatDate: (timestamp, options) => formatDate(timestamp, options, locale),
  };
}
