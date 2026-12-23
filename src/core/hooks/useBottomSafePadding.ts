import { useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SAFE_AREA_CONFIG } from '@/core/constants/layout';

/**
 * Global hook for safe bottom padding across the entire app.
 * Guarantees content and buttons sit safely above the navigation bar / gesture pill
 * with consistent extra breathing room after content is completed.
 *
 * Modeled after enterprise fintech reference architecture.
 *
 * @param basePadding - Minimum padding to apply (defaults to SAFE_AREA_CONFIG.FOOTER_BASE_PADDING = 12)
 */
export const useBottomSafePadding = (
  basePadding: number = SAFE_AREA_CONFIG.FOOTER_BASE_PADDING
) => {
  const insets = useSafeAreaInsets();

  return useMemo(() => {
    return insets.bottom > 0 ? insets.bottom + basePadding : basePadding;
  }, [basePadding, insets.bottom]);
};

/**
 * Returns raw safe area bottom inset.
 */
export const useBottomInset = () => {
  const insets = useSafeAreaInsets();
  return insets.bottom;
};
