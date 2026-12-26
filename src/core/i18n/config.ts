/**
 * Centralized BCP-47 locale registry for BahiHisab.
 * Adding a future language (e.g. 'gu', 'mr', 'pa') only requires adding an entry here
 * and creating the matching JSON file under `locales/`.
 */
export type AppLocale = 'hi-Latn' | 'en' | 'hi';

export interface LocaleOption {
  code: AppLocale;
  label: string;
  nativeLabel: string;
  badge?: string;
  preview: string;
  description: string;
}

export const DEFAULT_LOCALE: AppLocale = 'hi-Latn';
export const FALLBACK_LOCALE: AppLocale = 'en';

export const SUPPORTED_LOCALES: readonly LocaleOption[] = [
  {
    code: 'hi-Latn',
    label: 'Hinglish',
    nativeLabel: 'Hinglish',
    badge: 'Default',
    preview: 'Lena hai • Dena hai • Aaj ki Bikri',
    description: 'Easy Hindi in English letters (recommended for Indian shops)',
  },
  {
    code: 'en',
    label: 'English',
    nativeLabel: 'English',
    preview: "To Receive • To Pay • Today's Sales",
    description: 'Clean business English across the app',
  },
  {
    code: 'hi',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    preview: 'लेना है • देना है • आज की बिक्री',
    description: 'Complete Devanagari Hindi experience',
  },
] as const;

const LOCALE_ALIASES: Record<string, AppLocale> = {
  'hi-latn': 'hi-Latn',
  hi_latn: 'hi-Latn',
  'hi-en': 'hi-Latn',
  hi_en: 'hi-Latn',
  hinglish: 'hi-Latn',
  en: 'en',
  'en-in': 'en',
  'en-us': 'en',
  hi: 'hi',
  'hi-in': 'hi',
};

export function normalizeLocale(raw?: string | null): AppLocale {
  if (!raw) return DEFAULT_LOCALE;
  const lowered = raw.trim().toLowerCase().replace(/_/g, '-');
  if (lowered in LOCALE_ALIASES) {
    return LOCALE_ALIASES[lowered];
  }
  const matched = SUPPORTED_LOCALES.find((l) => l.code.toLowerCase() === lowered);
  if (matched) return matched.code;
  return DEFAULT_LOCALE;
}

export function getLocaleOption(code?: string | null): LocaleOption {
  const normalized = normalizeLocale(code);
  return SUPPORTED_LOCALES.find((l) => l.code === normalized) ?? SUPPORTED_LOCALES[0];
}
