import React, { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useAuthStore } from '@/core/store/auth.store';
import { checkAndRefreshPreemptively } from '../utils/token';

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const { userToken, isHydrated } = useAuthStore();
  const appState = useRef(AppState.currentState);

  // 1. Run on initial mount (after hydration is complete)
  // We deliberately do NOT put userToken in the dependency array to prevent infinite loops
  // in case the backend returns an already-expired token.
  useEffect(() => {
    if (isHydrated && userToken) {
      // Cold boot (First Time Open): Force refresh in production to validate session
      const shouldForceRefresh = !__DEV__;
      checkAndRefreshPreemptively(userToken, shouldForceRefresh);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated]);

  // 2. Run when app comes from background to foreground
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        // App has come to the foreground, check expiry but DO NOT force refresh
        const currentUserToken = useAuthStore.getState().userToken;
        if (currentUserToken) {
          checkAndRefreshPreemptively(currentUserToken, false);
        }
      }
      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, []);

  return <>{children}</>;
};
