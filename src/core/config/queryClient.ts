import { QueryClient, onlineManager } from '@tanstack/react-query';
import NetInfo from '@react-native-community/netinfo';
import { AxiosError } from 'axios';

// 🌐 1. Network Awareness (Online Manager integration with NetInfo)
onlineManager.setEventListener((setOnline) => {
  return NetInfo.addEventListener((state) => {
    setOnline(Boolean(state.isConnected && state.isInternetReachable !== false));
  });
});

/**
 * 🔄 2. Production Smart Retry Policy:
 * - Never retries Client Errors (401, 403, 404, 422).
 * - Retries Network errors or 5xx Server Errors up to 3 times with backoff.
 */
const smartRetry = (failureCount: number, error: unknown): boolean => {
  if (failureCount >= 3) return false;

  const axiosError = error as AxiosError | undefined;
  const status = axiosError?.response?.status ?? (error as { status?: number } | undefined)?.status;

  // Never retry client errors (4xx)
  if (status && status >= 400 && status < 500) {
    return false;
  }

  return true;
};

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes default soft cache
      gcTime: 1000 * 60 * 20, // 20 minutes garbage collection
      retry: smartRetry,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30_000), // Exponential Backoff
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: false, // 🛑 Mutations should NOT auto-retry by default on error
    },
  },
});
