import React from 'react';
import { useWindowDimensions } from 'react-native';
import { FlashList, FlashListProps } from '@shopify/flash-list';

export const FEED_SCROLL_POSITION = { disabled: true } as const;

/**
 * Feed lists append pages and reorder/filter data; they must not use chat-style anchoring.
 * Keep six viewports of render-ahead work to cover rapid flings and direction changes.
 * FlashList v2 measures actual sizes; estimatedItemSize is intentionally not supported.
 */
export function AppFlashList<T>({
  drawDistance,
  maintainVisibleContentPosition = FEED_SCROLL_POSITION,
  ...props
}: FlashListProps<T>) {
  const { height } = useWindowDimensions();
  return (
    <FlashList
      {...props}
      drawDistance={drawDistance ?? height * 6}
      maintainVisibleContentPosition={maintainVisibleContentPosition}
      keyboardShouldPersistTaps={props.keyboardShouldPersistTaps ?? 'handled'}
    />
  );
}
