import React, { useCallback, useEffect, useRef } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { FlashListProps, FlashListRef } from '@shopify/flash-list';
import { TransactionRowPresentation } from '../../utils/transactionRowPresentation';
import { AppFlashList } from '@/components/ui/organisms/AppFlashList';
import { TransactionItem } from '@/types/transactions';
import {
  FEED_PREFETCH_SCROLL_PROGRESS,
  calculateRemainingFeedDistance,
  getLastPagePrefetchThreshold,
  shouldTriggerFeedPrefetch,
  type FeedScrollMetrics,
} from '../../utils/feedScrollHelpers';

export type DetailsListElement =
  | { type: 'transaction_header'; title: string }
  | {
      type: 'transaction_item';
      data: TransactionItem;
      display: TransactionRowPresentation;
      showDivider?: boolean;
    }
  | { type: 'transaction_loading' }
  | { type: 'transaction_empty' }
  | { type: 'members' }
  | { type: 'ledgers' }
  | { type: 'balance' }
  | { type: 'activity' };

type SafeFlashListProps<T> = FlashListProps<T> & React.RefAttributes<FlashListRef<T>>;
export const SafeFlashList = AppFlashList as unknown as React.ComponentType<
  SafeFlashListProps<DetailsListElement>
>;

// Stable data keys keep measured layouts attached to the same item after deletion/refetch.
export const detailsListKeyExtractor = (item: DetailsListElement): string => {
  if (item.type === 'transaction_item') return `transaction-${item.data.id}`;
  if (item.type === 'transaction_header') return `header-${item.title}`;
  return item.type;
};

export const detailsListItemType = (item: DetailsListElement): string => item.type;

export {
  FEED_PREFETCH_SCROLL_PROGRESS,
  calculateRemainingFeedDistance,
  getLastPagePrefetchThreshold,
  shouldTriggerFeedPrefetch,
  type FeedScrollMetrics,
};

interface UseFeedScrollPrefetchOptions {
  scopeKey: string;
  loadedPageCount: number;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  isBackgroundRefreshing: boolean;
  onLoadMore: () => void;
  onDrag?: () => void;
}

/**
 * Ref-only scroll handler for top-down feeds that prefetches ONE next cursor page once
 * the user scrolls ~40% into the *last loaded page* (never 40% of total height, which
 * would cascade endlessly on multi-page lists). Causes zero React re-renders per scroll event.
 */
export function useFeedScrollPrefetch({
  scopeKey,
  loadedPageCount,
  hasNextPage,
  isFetchingNextPage,
  isBackgroundRefreshing,
  onLoadMore,
  onDrag,
}: UseFeedScrollPrefetchOptions) {
  const hasUserDraggedRef = useRef(false);
  const lastOffsetYRef = useRef<number | null>(null);
  const metricsRef = useRef<FeedScrollMetrics | null>(null);
  const inFlightScopeRef = useRef<string | null>(null);
  const lastRequestedFromPageCountRef = useRef<number | null>(null);
  const pendingAfterRefreshRef = useRef(false);

  const latestRef = useRef({
    scopeKey,
    loadedPageCount,
    hasNextPage,
    isFetchingNextPage,
    isBackgroundRefreshing,
    onLoadMore,
  });
  latestRef.current = {
    scopeKey,
    loadedPageCount,
    hasNextPage,
    isFetchingNextPage,
    isBackgroundRefreshing,
    onLoadMore,
  };

  useEffect(() => {
    hasUserDraggedRef.current = false;
    lastOffsetYRef.current = null;
    metricsRef.current = null;
    inFlightScopeRef.current = null;
    lastRequestedFromPageCountRef.current = null;
    pendingAfterRefreshRef.current = false;
  }, [scopeKey]);

  useEffect(() => {
    if (!isFetchingNextPage && inFlightScopeRef.current === scopeKey) {
      inFlightScopeRef.current = null;
    }

    if (
      lastRequestedFromPageCountRef.current !== null &&
      loadedPageCount > lastRequestedFromPageCountRef.current
    ) {
      lastRequestedFromPageCountRef.current = null;
    }

    if (
      !isFetchingNextPage &&
      !isBackgroundRefreshing &&
      pendingAfterRefreshRef.current &&
      hasNextPage &&
      metricsRef.current &&
      lastRequestedFromPageCountRef.current !== loadedPageCount
    ) {
      pendingAfterRefreshRef.current = false;
      const remaining = calculateRemainingFeedDistance(metricsRef.current);
      const zone = getLastPagePrefetchThreshold({
        contentHeight: metricsRef.current.contentHeight,
        viewportHeight: metricsRef.current.viewportHeight,
        loadedPageCount,
      });
      if (remaining !== null && zone !== null && remaining <= zone) {
        inFlightScopeRef.current = scopeKey;
        lastRequestedFromPageCountRef.current = loadedPageCount;
        onLoadMore();
      }
    }
  }, [
    isFetchingNextPage,
    isBackgroundRefreshing,
    hasNextPage,
    loadedPageCount,
    scopeKey,
    onLoadMore,
  ]);

  const handleScrollBeginDrag = useCallback(() => {
    onDrag?.();
    hasUserDraggedRef.current = true;
  }, [onDrag]);

  const handleFeedScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const offsetY = contentOffset.y;
    const metrics: FeedScrollMetrics = {
      offsetY,
      contentHeight: contentSize.height,
      viewportHeight: layoutMeasurement.height,
    };
    metricsRef.current = metrics;

    const prevOffset = lastOffsetYRef.current;
    lastOffsetYRef.current = offsetY;
    if (prevOffset === null) return;

    const isMovingOlder = offsetY > prevOffset;
    const state = latestRef.current;

    if (state.isBackgroundRefreshing) {
      const remaining = calculateRemainingFeedDistance(metrics);
      const zone = getLastPagePrefetchThreshold({
        contentHeight: metrics.contentHeight,
        viewportHeight: metrics.viewportHeight,
        loadedPageCount: state.loadedPageCount,
      });
      if (
        hasUserDraggedRef.current &&
        isMovingOlder &&
        state.hasNextPage &&
        remaining !== null &&
        zone !== null &&
        remaining <= zone
      ) {
        pendingAfterRefreshRef.current = true;
      }
      return;
    }

    if (
      shouldTriggerFeedPrefetch({
        metrics,
        loadedPageCount: state.loadedPageCount,
        lastRequestedFromPageCount: lastRequestedFromPageCountRef.current,
        hasUserDragged: hasUserDraggedRef.current,
        isMovingOlder,
        hasNextPage: state.hasNextPage,
        isFetchingNextPage: state.isFetchingNextPage,
        isInFlightForScope: inFlightScopeRef.current === state.scopeKey,
      })
    ) {
      inFlightScopeRef.current = state.scopeKey;
      lastRequestedFromPageCountRef.current = state.loadedPageCount;
      state.onLoadMore();
    }
  }, []);

  return { handleScrollBeginDrag, handleFeedScroll };
}
