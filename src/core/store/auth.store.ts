import { authMultiplexStorage } from '@/core/services/token.service';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { APP_CONSTANTS } from '@/core/constants/app.constants';

import { queryClient } from '@/core/config/queryClient';
import { clearPersistedQueryCache } from '@/core/config/queryPersistence';
import { resetRegisteredStores } from '@/core/session';
import { resetAxiosAuth } from '@/core/lib/axios';
import { useShortcutStore } from '@/core/store/shortcut.store';

// Types
import { AuthResponse, User } from '@/features/auth/types';

/**
 * Removes every in-memory value that belongs to the authenticated user.
 * This is deliberately shared by login and logout: clearing on login protects
 * against a previous session that ended unexpectedly (such as a deleted account).
 */
const clearUserSessionData = () => {
  try {
    // Abort old-account requests first so a late response cannot repopulate the cache.
    void queryClient.cancelQueries();
    queryClient.clear();
    clearPersistedQueryCache();
  } catch {
    // Cache cleanup must never block logging in or out.
  }

  // Clear network auth headers and invalidate in-flight refresh requests
  resetAxiosAuth();

  // Runs all registered store resets (selection, ai, ocr, error, imageViewer, etc.)
  resetRegisteredStores();
};

// 1. Define Store Interface
interface AuthState {
  // Persistent Data (Jo Disk par save hoga)
  userToken: string | null;
  refreshToken: string | null;
  user: User | null;
  hasSeenOnboarding: boolean;

  // Session Data (Jo App restart hone par reset hona chahiye)
  isLoading: boolean; // API calls ke liye
  isHydrated: boolean; // Startup check ke liye ✅ NEW

  // Actions
  login: (data: AuthResponse) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  logout: () => void;
  setIsLoading: (loading: boolean) => void;
  finishOnboarding: () => void;
  setHydrated: () => void;
  setUser: (user: User) => void;

  // Temporary Auth Data (For phone verification)
  tempAuthData: AuthResponse | null;
  setTempAuthData: (data: AuthResponse | null) => void;
}

// 2. Create Store
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      // Initial State
      userToken: null,
      refreshToken: null,
      user: null,
      hasSeenOnboarding: false,
      tempAuthData: null,

      isLoading: false, // Default false rakhein (API ke liye)
      isHydrated: false, // Default false (Startup ke liye)

      // Actions
      login: (data: AuthResponse) => {
        clearUserSessionData();
        set({
          userToken: data.accessToken,
          refreshToken: data.refreshToken,
          user: data.user,
          isLoading: false,
          tempAuthData: null, // Clear temp data on full login
        });
      },

      setTokens: (accessToken, refreshToken) => {
        set((state) => ({
          ...state,
          userToken: accessToken,
          refreshToken: refreshToken,
        }));
      },

      logout: () => {
        clearUserSessionData();
        useShortcutStore.getState().setPendingAction(null);
        set({
          userToken: null,
          refreshToken: null,
          user: null,
          isLoading: false,
          tempAuthData: null,
        });
      },

      setIsLoading: (loading) => {
        set({ isLoading: loading });
      },

      finishOnboarding: () => {
        set({ hasSeenOnboarding: true });
      },

      // ✅ Layout ko batane ke liye ki data load ho gaya
      setHydrated: () => {
        set({ isHydrated: true });
      },

      setUser: (user: User) => {
        set({ user });
      },

      setTempAuthData: (data) => {
        set({ tempAuthData: data });
      },
    }),
    {
      name: APP_CONSTANTS.STORAGE_KEYS.AUTH_STORAGE,
      storage: createJSONStorage(() => authMultiplexStorage),

      // ✅ CRITICAL: isLoading aur isHydrated ko kabhi save mat karna
      // Humne tempAuthData ko bhi save nahi kiya taaki session fresh rahe
      partialize: (state) => ({
        userToken: state.userToken,
        refreshToken: state.refreshToken,
        user: state.user,
        hasSeenOnboarding: state.hasSeenOnboarding,
      }),

      // ✅ Hydration Finish Logic
      onRehydrateStorage: () => (state, error) => {
        if (error) {
          // Safe fallback: never freeze startup if storage read fails
          useAuthStore.setState({
            isHydrated: true,
            userToken: null,
            refreshToken: null,
            user: null,
          });
          return;
        }
        state?.setHydrated();
      },
    }
  )
);
