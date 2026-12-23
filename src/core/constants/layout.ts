import { Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

export const LAYOUT = {
  window: {
    width,
    height,
  },
  isSmallDevice: width < 375,
};

/**
 * Centralized Safe Area & Layout Configuration
 * Single Source of Truth for top header spacing, tab bar clearance, and footer metrics.
 * Designed for fintech-level consistency across all devices and orientations.
 */
export const SAFE_AREA_CONFIG = {
  /**
   * Spacing between device safe area status bar (insets.top) and header content.
   * Central place to adjust top gap for all screens.
   */
  HEADER_TOP_GAP: 1,

  /**
   * Universal horizontal screen padding (left & right breathing room)
   * used across all screen containers, headers, and fixed bottom action buttons.
   * Modifying this single value scales the entire app's horizontal grid (e.g. 16 or 20).
   */
  SCREEN_PADDING_HORIZONTAL: 16,

  /**
   * Base height of the MainTabs bottom bar (excluding bottom inset).
   */
  TAB_BAR_BASE_HEIGHT: 72,

  /**
   * Additional clearance after scrolling in screens with bottom tab navigation,
   * guaranteeing the last element has generous breathing room and is never cut off.
   */
  TAB_SCROLL_CLEARANCE: 16,

  /**
   * Base bottom clearance for normal screens without bottom tabs
   * (breathing room above device navigation bar or gesture pill).
   */
  NORMAL_SCROLL_CLEARANCE: 16,

  /**
   * Base padding inside fixed ScreenFooter action bars above the home indicator / safe area.
   */
  FOOTER_BASE_PADDING: 12,
} as const;

/**
 * Total height occupied by the bottom tab bar.
 */
export const getBottomTabBarHeight = (bottomInset: number = 0) => {
  return SAFE_AREA_CONFIG.TAB_BAR_BASE_HEIGHT + bottomInset;
};

/**
 * Total scroll padding bottom for screens with bottom tab navigation
 * (Tab bar height + bottom inset + clearance margin).
 */
export const getTabScreenScrollPadding = (
  bottomInset: number = 0,
  extra: number = SAFE_AREA_CONFIG.TAB_SCROLL_CLEARANCE
) => {
  return getBottomTabBarHeight(bottomInset) + extra;
};

/**
 * Total scroll padding bottom for normal screens without bottom tab navigation
 * (Bottom inset + clearance margin, or clean 16px when bottomInset is 0).
 */
export const getNormalScreenScrollPadding = (
  bottomInset: number = 0,
  extra: number = SAFE_AREA_CONFIG.NORMAL_SCROLL_CLEARANCE
) => {
  return (bottomInset > 0 ? bottomInset : 0) + extra;
};

/**
 * Total padding bottom for fixed footer buttons (Save, Submit, Delete, etc.).
 */
export const getBottomSafePadding = (
  bottomInset: number = 0,
  basePadding: number = SAFE_AREA_CONFIG.FOOTER_BASE_PADDING
) => {
  return bottomInset > 0 ? bottomInset + basePadding : basePadding;
};

/**
 * Returns top padding for headers including the centralized gap.
 */
export const getHeaderTopPadding = (
  topInset: number = 0,
  gap: number = SAFE_AREA_CONFIG.HEADER_TOP_GAP
) => {
  return topInset > 0 ? topInset + gap : Math.max(gap + 8, 12);
};

