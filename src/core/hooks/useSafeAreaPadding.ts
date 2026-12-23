import { useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  SAFE_AREA_CONFIG,
  getBottomTabBarHeight,
  getTabScreenScrollPadding,
  getNormalScreenScrollPadding,
  getBottomSafePadding,
  getHeaderTopPadding,
} from '@/core/constants/layout';

export interface UseSafeAreaPaddingOptions {
  /** Optional custom top gap override (defaults to SAFE_AREA_CONFIG.HEADER_TOP_GAP) */
  topGap?: number;
  /** Optional custom bottom tab clearance override (defaults to SAFE_AREA_CONFIG.TAB_SCROLL_CLEARANCE) */
  tabClearance?: number;
  /** Optional custom normal scroll clearance override (defaults to SAFE_AREA_CONFIG.NORMAL_SCROLL_CLEARANCE) */
  normalClearance?: number;
  /** Optional custom footer base padding override (defaults to SAFE_AREA_CONFIG.FOOTER_BASE_PADDING) */
  footerBasePadding?: number;
}

/**
 * Enterprise-grade Safe Area Padding hook.
 * Single source of truth for all layout metrics across the app.
 *
 * Provides:
 * - `headerTopPadding`: Top safe area inset + 1px header spacing.
 * - `tabBarHeight`: Total floating tab bar height.
 * - `tabScrollPadding`: Safe padding after scroll in tab screens (tab bar + inset + 20px clearance).
 * - `normalScrollPadding`: Safe padding after scroll in non-tab screens (inset + 20px clearance).
 * - `footerBottomPadding`: Safe padding for fixed bottom CTA buttons.
 * - Pre-built memoized style objects for immediate spreading.
 */
export const useSafeAreaPadding = (options?: UseSafeAreaPaddingOptions) => {
  const insets = useSafeAreaInsets();

  const topGap = options?.topGap ?? SAFE_AREA_CONFIG.HEADER_TOP_GAP;
  const tabClearance = options?.tabClearance ?? SAFE_AREA_CONFIG.TAB_SCROLL_CLEARANCE;
  const normalClearance = options?.normalClearance ?? SAFE_AREA_CONFIG.NORMAL_SCROLL_CLEARANCE;
  const footerBasePadding = options?.footerBasePadding ?? SAFE_AREA_CONFIG.FOOTER_BASE_PADDING;

  return useMemo(() => {
    const headerTopPadding = getHeaderTopPadding(insets.top, topGap);
    const tabBarHeight = getBottomTabBarHeight(insets.bottom);
    const tabScrollPadding = getTabScreenScrollPadding(insets.bottom, tabClearance);
    const normalScrollPadding = getNormalScreenScrollPadding(insets.bottom, normalClearance);
    const footerBottomPadding = getBottomSafePadding(insets.bottom, footerBasePadding);

    return {
      insets,
      // Metrics
      headerTopPadding,
      tabBarHeight,
      tabScrollPadding,
      normalScrollPadding,
      footerBottomPadding,
      topGap,
      screenPaddingHorizontal: SAFE_AREA_CONFIG.SCREEN_PADDING_HORIZONTAL,

      // Convenience Style Objects
      headerStyle: { paddingTop: headerTopPadding },
      tabScrollStyle: { paddingBottom: tabScrollPadding },
      normalScrollStyle: { paddingBottom: normalScrollPadding },
      footerStyle: { paddingBottom: footerBottomPadding },
      screenHorizontalStyle: { paddingHorizontal: SAFE_AREA_CONFIG.SCREEN_PADDING_HORIZONTAL },
    };
  }, [
    insets,
    topGap,
    tabClearance,
    normalClearance,
    footerBasePadding,
  ]);
};
