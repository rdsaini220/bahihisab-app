import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';
import { QueryClientProvider, focusManager } from '@tanstack/react-query';
import { queryClient } from '../config/queryClient';
import {
  hydratePersistedQueryCache,
  subscribeQueryCachePersistence,
} from '../config/queryPersistence';
import { useAuthStore } from '../store/auth.store';

interface QueryProviderProps {
  children: React.ReactNode;
}

function onAppStateChange(status: AppStateStatus) {
  if (Platform.OS !== 'web') {
    focusManager.setFocused(status === 'active');
  }
}

export const QueryProvider: React.FC<QueryProviderProps> = ({ children }) => {
  const isAuthenticated = useAuthStore((state) => Boolean(state.userToken));
  const hasHydratedRef = useRef(false);

  // Hydrate cached lookup data once per authenticated session before first paint
  useLayoutEffect(() => {
    if (isAuthenticated && !hasHydratedRef.current) {
      hydratePersistedQueryCache(queryClient);
      hasHydratedRef.current = true;
    } else if (!isAuthenticated) {
      hasHydratedRef.current = false;
    }
  }, [isAuthenticated]);

  useEffect(() => {
    const appStateSub = AppState.addEventListener('change', onAppStateChange);
    const persistUnsub = subscribeQueryCachePersistence(queryClient);

    return () => {
      appStateSub.remove();
      persistUnsub();
    };
  }, []);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};
