import React, { createContext, PropsWithChildren, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useColorScheme, Appearance } from 'react-native';
import { VariableContextProvider } from 'nativewind';
import { useAuthStore } from '../store/auth.store';

import { storageService } from '@/core/lib/storage';
import { APP_CONSTANTS } from '@/core/constants/app.constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Import centralized design tokens
import { colors } from '../theme/colors';

export type ThemeMode = 'light' | 'dark';

interface ThemeContextType {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  isDark: boolean;
}

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const getInitialTheme = (): ThemeMode => {
  // 1. Mobile Cache (MMKV - fast synchronous lookup)
  const cachedTheme = storageService.get(APP_CONSTANTS.STORAGE_KEYS.THEME_STORAGE);
  if (cachedTheme === 'dark' || cachedTheme === 'light') {
    return cachedTheme;
  }

  // 2. Persisted user preferences in Auth Store
  const user = useAuthStore.getState().user;
  const userTheme = user?.preferences?.theme;
  if (userTheme === 'dark' || userTheme === 'light') {
    return userTheme;
  }

  // 3. System Appearance fallback
  const system = Appearance.getColorScheme();
  return system === 'dark' ? 'dark' : 'light';
};

// Generate light theme variables dynamically from theme files (Exact 1:1 match with global.css :root)
const lightThemeVars = {
  // Colors (using NativeWind v5 --color- prefixes)
  '--color-background': colors.background,
  '--color-foreground': colors.foreground,

  '--color-card': colors.card,
  '--color-card-foreground': colors.cardForeground,

  '--color-popover': colors.popover,
  '--color-popover-foreground': colors.popoverForeground,

  '--color-primary': colors.primary,
  '--color-primary-foreground': colors.white,

  '--color-secondary': colors.secondary,
  '--color-secondary-foreground': colors.white,

  '--color-muted': colors.muted,
  '--color-muted-foreground': colors.mutedForeground,

  '--color-accent': colors.accent,
  '--color-accent-foreground': colors.white,

  '--color-border': colors.border,
  '--color-input': colors.input,
  '--color-ring': colors.ring,

  '--color-highlight': colors.highlight,
  '--color-highlight-foreground': colors.highlightForeground,
  '--color-emerald-soft': colors.emeraldSoft,
  '--color-success-dark': colors.successDark,
  '--color-warning-dark': colors.warningDark,
  '--color-error-dark': colors.errorDark,
  '--color-info-dark': colors.infoDark,

  '--color-success': colors.success,
  '--color-success-soft': colors.successSoft,
  '--color-warning': colors.warning,
  '--color-warning-soft': colors.warningSoft,
  '--color-error': colors.error,
  '--color-error-soft': colors.errorSoft,
  '--color-info': colors.info,
  '--color-info-soft': colors.infoSoft,
  '--color-primary-soft': colors.finance.primarySoft,
  '--color-muted-foreground-soft': colors.mutedForegroundSoft,
  '--color-tab-active-bg': colors.tabActiveBg,
};

// Generate dark theme variables dynamically from theme files (Exact 1:1 match with global.css .dark)
const darkThemeVars = {
  // Colors (using NativeWind v5 --color- prefixes)
  '--color-background': colors.dark.background,
  '--color-foreground': colors.dark.foreground,

  '--color-card': colors.dark.card,
  '--color-card-foreground': colors.dark.cardForeground,

  '--color-popover': colors.dark.popover,
  '--color-popover-foreground': colors.dark.popoverForeground,

  '--color-primary': colors.primary,
  '--color-primary-foreground': colors.white,

  '--color-secondary': colors.dark.secondary,
  '--color-secondary-foreground': colors.dark.secondaryForeground,

  '--color-muted': colors.dark.muted,
  '--color-muted-foreground': colors.dark.mutedForeground,

  '--color-accent': colors.dark.accent,
  '--color-accent-foreground': colors.dark.accentForeground,

  '--color-border': colors.dark.border,
  '--color-input': colors.dark.input,
  '--color-ring': colors.dark.ring,

  '--color-highlight': colors.dark.highlight,
  '--color-highlight-foreground': colors.dark.highlightForeground,
  '--color-emerald-soft': colors.dark.emeraldSoft,
  '--color-success-dark': colors.dark.successDark,
  '--color-warning-dark': colors.dark.warningDark,
  '--color-error-dark': colors.dark.errorDark,
  '--color-info-dark': colors.dark.infoDark,

  '--color-success': colors.success,
  '--color-success-soft': colors.dark.successSoft,
  '--color-warning': colors.warning,
  '--color-warning-soft': colors.dark.warningSoft,
  '--color-error': colors.error,
  '--color-error-soft': colors.dark.errorSoft,
  '--color-info': colors.info,
  '--color-info-soft': colors.dark.infoSoft,
  '--color-primary-soft': colors.dark.primarySoft,
  '--color-muted-foreground-soft': colors.dark.mutedForegroundSoft,
  '--color-tab-active-bg': colors.dark.tabActiveBg,
};

export function ThemeProvider({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme();
  const user = useAuthStore((state) => state.user);
  const userTheme = user?.preferences?.theme;
  const prevUserIdRef = useRef<string | undefined>(user?.id);

  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);

  // Sync with AsyncStorage cache on startup (fallback for mock MMKV / Expo Go)
  useEffect(() => {
    let isMounted = true;
    const loadCachedTheme = async () => {
      try {
        const stored = await AsyncStorage.getItem(APP_CONSTANTS.STORAGE_KEYS.THEME_STORAGE);
        if (isMounted && (stored === 'dark' || stored === 'light')) {
          setThemeState(stored);
          Appearance.setColorScheme(stored);
        }
      } catch {
        // Cache read failure is non-fatal
      }
    };
    loadCachedTheme();
    return () => {
      isMounted = false;
    };
  }, []);

  const userId = user?.id;

  // Account switch or initial login sync:
  // If user logs in with a specific theme preference, adapt it
  useEffect(() => {
    const isAccountSwitch = prevUserIdRef.current !== userId;
    prevUserIdRef.current = userId;

    if (isAccountSwitch && (userTheme === 'dark' || userTheme === 'light')) {
      setThemeState(userTheme);
      Appearance.setColorScheme(userTheme);
      storageService.set(APP_CONSTANTS.STORAGE_KEYS.THEME_STORAGE, userTheme);
      AsyncStorage.setItem(APP_CONSTANTS.STORAGE_KEYS.THEME_STORAGE, userTheme).catch(() => {});
    } else if (!userId && !storageService.get(APP_CONSTANTS.STORAGE_KEYS.THEME_STORAGE) && systemScheme) {
      // Guest with no manual preference follows system scheme
      setThemeState(systemScheme);
      Appearance.setColorScheme(systemScheme);
    }
  }, [userId, userTheme, systemScheme]);

  const isDark = theme === 'dark';

  // Stable callback for updating theme
  const setTheme = useCallback((newTheme: ThemeMode) => {
    setThemeState(newTheme);
    Appearance.setColorScheme(newTheme);
    // Persist immediately to mobile cache (MMKV + AsyncStorage fallback)
    storageService.set(APP_CONSTANTS.STORAGE_KEYS.THEME_STORAGE, newTheme);
    AsyncStorage.setItem(APP_CONSTANTS.STORAGE_KEYS.THEME_STORAGE, newTheme).catch(() => {});
  }, []);

  // Memoize theme CSS variables to avoid unnecessary NativeWind re-evaluations
  const themeVars = useMemo(() => (isDark ? darkThemeVars : lightThemeVars), [isDark]);

  // Memoize Context value to avoid triggering re-renders across all consumers on unrelated renders
  const contextValue = useMemo(
    () => ({
      theme,
      setTheme,
      isDark,
    }),
    [theme, setTheme, isDark]
  );

  return (
    <ThemeContext.Provider value={contextValue}>
      <VariableContextProvider value={themeVars}>{children}</VariableContextProvider>
    </ThemeContext.Provider>
  );
}
