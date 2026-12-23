export const FEED_PREFETCH_SCROLL_PROGRESS = 0.4;

export interface FeedScrollMetrics {
  offsetY: number;
  contentHeight: number;
  viewportHeight: number;
}

/**
 * Returns remaining pixels from the bottom edge of the viewport to the end of content,
 * or `null` when content fits completely inside the viewport (`scrollableHeight <= 0`).
 */
export function calculateRemainingFeedDistance({
  offsetY,
  contentHeight,
  viewportHeight,
}: FeedScrollMetrics): number | null {
  const scrollableHeight = contentHeight - viewportHeight;
  if (scrollableHeight <= 0) return null;
  return Math.max(0, contentHeight - (offsetY + viewportHeight));
}

/**
 * Computes the prefetch zone height relative to the *last loaded page* (not total
 * accumulated list height), so pagination never cascades across pages when the user
 * is past 40% of the total list.
 *
 * - On page 1: triggers once 40% of the scrollable range is traversed.
 * - On page N: triggers once the user enters the last 60% of page N (~40% into page N).
 */
export function getLastPagePrefetchThreshold({
  contentHeight,
  viewportHeight,
  loadedPageCount,
  progressThreshold = FEED_PREFETCH_SCROLL_PROGRESS,
}: {
  contentHeight: number;
  viewportHeight: number;
  loadedPageCount: number;
  progressThreshold?: number;
}): number | null {
  const scrollableHeight = contentHeight - viewportHeight;
  if (scrollableHeight <= 0 || loadedPageCount <= 0) return null;

  const remainingRatio = Math.max(0, Math.min(1, 1 - progressThreshold));
  const avgPageHeight = contentHeight / loadedPageCount;
  const maxPageHeight = viewportHeight * 4;
  const boundedPageHeight = Math.min(avgPageHeight, maxPageHeight);
  return Math.min(scrollableHeight * remainingRatio, boundedPageHeight * remainingRatio);
}

/**
 * Pure decision helper for whether to dispatch the next cursor page.
 * Ensures at most one auto-prefetch per `loadedPageCount`.
 */
export function shouldTriggerFeedPrefetch({
  metrics,
  loadedPageCount,
  lastRequestedFromPageCount,
  hasUserDragged,
  isMovingOlder,
  hasNextPage,
  isFetchingNextPage,
  isInFlightForScope,
  threshold = FEED_PREFETCH_SCROLL_PROGRESS,
}: {
  metrics: FeedScrollMetrics;
  loadedPageCount: number;
  lastRequestedFromPageCount: number | null;
  hasUserDragged: boolean;
  isMovingOlder: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  isInFlightForScope: boolean;
  threshold?: number;
}): boolean {
  if (
    !hasUserDragged ||
    !isMovingOlder ||
    !hasNextPage ||
    isFetchingNextPage ||
    isInFlightForScope ||
    loadedPageCount <= 0 ||
    lastRequestedFromPageCount === loadedPageCount
  ) {
    return false;
  }

  const remainingDistance = calculateRemainingFeedDistance(metrics);
  const prefetchZone = getLastPagePrefetchThreshold({
    contentHeight: metrics.contentHeight,
    viewportHeight: metrics.viewportHeight,
    loadedPageCount,
    progressThreshold: threshold,
  });

  return remainingDistance !== null && prefetchZone !== null && remainingDistance <= prefetchZone;
}
