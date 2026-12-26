import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { httpClient } from '@/core/lib/axios';
import { useAuthStore } from '@/core/store/auth.store';
import { useShopStore } from '@/core/store/shop.store';
import {
  DEFAULT_LOCALE,
  FALLBACK_LOCALE,
  normalizeLocale,
  type AppLocale,
} from './config';
import hiLatn from './locales/hi-Latn.json';
import en from './locales/en.json';
import hi from './locales/hi.json';

export const i18nResources = {
  'hi-Latn': { translation: hiLatn },
  en: { translation: en },
  hi: { translation: hi },
} as const;

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources: i18nResources,
    lng: normalizeLocale(useShopStore.getState().locale ?? DEFAULT_LOCALE),
    fallbackLng: [DEFAULT_LOCALE, FALLBACK_LOCALE],
    interpolation: {
      escapeValue: false,
    },
    returnNull: false,
  });
}

// Keep i18next synchronized whenever Zustand persists/hydrates locale
useShopStore.subscribe((state, prev) => {
  const next = normalizeLocale(state.locale);
  const old = normalizeLocale(prev.locale);
  if (next !== old || i18n.language !== next) {
    void i18n.changeLanguage(next);
  }
});

/**
 * Single source of truth for switching the app language:
 *   1. Updates local Zustand store (persisted offline immediately)
 *   2. Updates live i18next instance (instant UI re-render across screens)
 *   3. Best-effort syncs preference to backend DB (`PATCH /users/me/profile`) when logged in
 */
export async function changeAppLanguage(
  nextLocale: AppLocale,
  options?: { syncBackend?: boolean }
): Promise<void> {
  const canonical = normalizeLocale(nextLocale);
  useShopStore.getState().setLocale(canonical);
  await i18n.changeLanguage(canonical);

  const shouldSync = options?.syncBackend !== false;
  const userToken = useAuthStore.getState().userToken;
  if (shouldSync && userToken) {
    try {
      await httpClient.patch('/users/me/profile', {
        preferences: { language: canonical },
      });
    } catch {
      // Offline-safe: local locale stays active and axios sends X-App-Lang on every request
    }
  }
}

export { i18n };
export * from './config';
