import { useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  getTabScreenScrollPadding,
  getBottomTabBarHeight,
  SAFE_AREA_CONFIG,
} from '@/core/constants/layout';

/**
 * Padding for scrollable content behind floating tab bar.
 * Reserves tab bar height + clear margin + safe bottom inset.
 */
export const useTabPadding = (extraClearance: number = SAFE_AREA_CONFIG.TAB_SCROLL_CLEARANCE) => {
  const insets = useSafeAreaInsets();

  return useMemo(() => {
    const paddingBottom = getTabScreenScrollPadding(insets.bottom, extraClearance);

    return {
      paddingBottom,
      tabBarHeight: getBottomTabBarHeight(insets.bottom),
      contentContainerStyle: {
        paddingBottom,
      },
    };
  }, [insets.bottom, extraClearance]);
};