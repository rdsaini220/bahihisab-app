/**
 * Backwards-compatible shim wrapping our new i18next resources (`src/core/i18n/`).
 * Prefer `useTranslation()` from `react-i18next` for new or updated screens.
 */
import hiLatn from './locales/hi-Latn.json';
import en from './locales/en.json';
import hi from './locales/hi.json';
import { normalizeLocale, type AppLocale } from './config';

export type { AppLocale };

export const MESSAGES = {
  'hi-Latn': hiLatn,
  en,
  hi,
} as const;

export function getMessages(locale: string = 'hi-Latn') {
  const canonical = normalizeLocale(locale);
  return MESSAGES[canonical] ?? MESSAGES['hi-Latn'];
}
