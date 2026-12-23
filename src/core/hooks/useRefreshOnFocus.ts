import { useCallback, useEffect, useRef } from 'react';
import { useFocusEffect } from 'expo-router';
import { useQueryClient, type InfiniteData, type QueryKey } from '@tanstack/react-query';

export interface UseRefreshOnFocusOptions {
  queryKey?: QueryKey;
  refetch?: () => unknown;
  enabled?: boolean;
  staleTime?: number;
  /** When true, trims cached infinite-query pages to page 1 before a stale focus refetch. */
  trimInfiniteOnRefetch?: boolean;
}

export interface FocusQueryStateSnapshot {
  isInvalidated: boolean;
  dataUpdatedAt: number;
  fetchStatus: 'fetching' | 'paused' | 'idle';
}

/**
 * Determines whether a focused query should trigger a network refetch:
 * - Never double-fetches if already in-flight (`fetchStatus === 'fetching'`).
 * - Always refetches if explicitly invalidated (even on first focus).
 * - Otherwise skips the initial mount focus and refetches once `staleTime` elapses.
 */
export function shouldRefetchOnFocus({
  queryState,
  staleTime,
  isFirstFocus,
  now = Date.now(),
}: {
  queryState: FocusQueryStateSnapshot | undefined;
  staleTime: number;
  isFirstFocus: boolean;
  now?: number;
}): boolean {
  if (!queryState) return false;
  if (queryState.fetchStatus === 'fetching') return false;
  if (queryState.isInvalidated) return true;
  if (isFirstFocus) return false;
  const lastUpdated = queryState.dataUpdatedAt || 0;
  return now - lastUpdated >= staleTime;
}

/**
 * Refetch when the screen gains focus (tab switch / back navigation / home),
 * or when a sub-tab query becomes enabled/key-changed while the screen is already focused.
 */
export function useRefreshOnFocus({
  queryKey,
  refetch,
  enabled = true,
  staleTime = 1000 * 60 * 5,
  trimInfiniteOnRefetch = false,
}: UseRefreshOnFocusOptions) {
  const queryClient = useQueryClient();
  const isFirstFocus = useRef(true);
  const isScreenFocusedRef = useRef(false);

  const refetchRef = useRef(refetch);
  refetchRef.current = refetch;
  const queryKeyRef = useRef(queryKey);
  queryKeyRef.current = queryKey;
  const serializedKey = queryKey ? JSON.stringify(queryKey) : '';

  const triggerIfNeeded = useCallback(
    (firstFocusFlag: boolean) => {
      const currentKey = queryKeyRef.current;
      if (currentKey) {
        // `exact` prevents a prefix key from accidentally using another query's state.
        const query = queryClient.getQueryCache().find({ queryKey: currentKey, exact: true });
        if (!query) {
          return;
        }

        const shouldRefetch = shouldRefetchOnFocus({
          queryState: {
            isInvalidated: query.state.isInvalidated,
            dataUpdatedAt: query.state.dataUpdatedAt || 0,
            fetchStatus: query.state.fetchStatus,
          },
          staleTime,
          isFirstFocus: firstFocusFlag,
        });

        if (shouldRefetch) {
          if (trimInfiniteOnRefetch) {
            queryClient.setQueryData<InfiniteData<unknown>>(currentKey, (old) => {
              if (!old || !Array.isArray(old.pages) || old.pages.length <= 1) return old;
              return {
                pages: old.pages.slice(0, 1),
                pageParams: Array.isArray(old.pageParams) ? old.pageParams.slice(0, 1) : [],
              };
            });
          }
          if (refetchRef.current) {
            void refetchRef.current();
          } else {
            void queryClient.refetchQueries({
              queryKey: currentKey,
              type: 'active',
            });
          }
        }
        return;
      }

      if (!firstFocusFlag && refetchRef.current) {
        void refetchRef.current();
      }
    },
    [queryClient, staleTime, trimInfiniteOnRefetch]
  );

  useFocusEffect(
    useCallback(() => {
      isScreenFocusedRef.current = true;
      if (!enabled) {
        return () => {
          isScreenFocusedRef.current = false;
        };
      }

      const wasFirstFocus = isFirstFocus.current;
      if (isFirstFocus.current) {
        isFirstFocus.current = false;
      }

      triggerIfNeeded(wasFirstFocus);

      return () => {
        isScreenFocusedRef.current = false;
      };
    }, [enabled, triggerIfNeeded])
  );

  const prevSubTabRef = useRef({ enabled, serializedKey });

  // Also handle sub-tab queries (e.g. Balance / Members / Hidden toggle) where `enabled` or `queryKey`
  // switches while the screen is already focused (never double-fires on initial mount).
  useEffect(() => {
    const prev = prevSubTabRef.current;
    const didSubTabChange = prev.enabled !== enabled || prev.serializedKey !== serializedKey;
    prevSubTabRef.current = { enabled, serializedKey };
    if (!didSubTabChange || !enabled || !isScreenFocusedRef.current) return;
    triggerIfNeeded(false);
  }, [enabled, serializedKey, triggerIfNeeded]);
}
